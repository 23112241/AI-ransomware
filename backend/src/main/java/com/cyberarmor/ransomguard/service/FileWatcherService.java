package com.cyberarmor.ransomguard.service;

import com.cyberarmor.ransomguard.dto.AIPredictionDto.PredictionResponse;
import com.cyberarmor.ransomguard.dto.AIPredictionDto.TelemetryPayload;
import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import com.cyberarmor.ransomguard.repository.MonitoredFolderRepository;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.ZonedDateTime;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

@Slf4j
@Service
@RequiredArgsConstructor
public class FileWatcherService {

    private final MonitoredFolderRepository folderRepository;
    private final EntropyCalculator entropyCalculator;
    private final CanaryTrapService canaryTrapService;
    private final AIServiceClient aiServiceClient;
    private final RansomwareMitigationService mitigationService;
    private final NotificationService notificationService;

    private final Map<Long, WatchSession> activeSessions = new ConcurrentHashMap<>();
    private final ExecutorService executorService = Executors.newCachedThreadPool();

    private static final Set<String> SUSPICIOUS_EXTENSIONS = Set.of(
            ".locked", ".crypto", ".enc", ".wnry", ".crypted", ".darkness", ".vault", ".aes", ".ransom"
    );

    @PostConstruct
    public void init() {
        log.info("Initializing FileWatcherService...");
        List<MonitoredFolder> folders = folderRepository.findByIsActiveTrue();
        for (MonitoredFolder folder : folders) {
            startWatching(folder);
        }
    }

    @PreDestroy
    public void cleanup() {
        activeSessions.values().forEach(WatchSession::stop);
        executorService.shutdownNow();
    }

    public synchronized void startWatching(MonitoredFolder folder) {
        if (activeSessions.containsKey(folder.getId())) {
            log.debug("Folder {} already being watched.", folder.getFolderPath());
            return;
        }

        Path path = Paths.get(folder.getFolderPath());
        if (!Files.exists(path)) {
            try {
                Files.createDirectories(path);
                log.info("Created directory for monitoring: {}", path);
            } catch (IOException e) {
                log.error("Failed to create directory {}: {}", path, e.getMessage());
                return;
            }
        }

        // Deploy canaries
        canaryTrapService.deployCanaries(folder);

        WatchSession session = new WatchSession(folder);
        activeSessions.put(folder.getId(), session);
        executorService.submit(session);
        log.info("Started real-time WatchService for: {} ({})", folder.getAliasName(), folder.getFolderPath());
    }

    public synchronized void stopWatching(Long folderId) {
        WatchSession session = activeSessions.remove(folderId);
        if (session != null) {
            session.stop();
            log.info("Stopped WatchService for folder ID: {}", folderId);
        }
    }

    private class WatchSession implements Runnable {
        private final MonitoredFolder folder;
        private volatile boolean running = true;
        private WatchService watchService;
        private final Map<WatchKey, Path> keyPathMap = new ConcurrentHashMap<>();

        // Sliding window buffers
        private final List<Double> entropyBuffer = new CopyOnWriteArrayList<>();
        private final AtomicInteger eventCount = new AtomicInteger(0);
        private final AtomicInteger renameCount = new AtomicInteger(0);
        private final AtomicInteger suspiciousExtCount = new AtomicInteger(0);
        private final AtomicInteger canaryHitFlag = new AtomicInteger(0);
        private final List<String> sampleFiles = new CopyOnWriteArrayList<>();

        public WatchSession(MonitoredFolder folder) {
            this.folder = folder;
        }

        public void stop() {
            running = false;
            try {
                if (watchService != null) {
                    watchService.close();
                }
            } catch (IOException ignored) {}
        }

        @Override
        public void run() {
            try {
                watchService = FileSystems.getDefault().newWatchService();
                Path root = Paths.get(folder.getFolderPath());
                registerAll(root);

                ScheduledExecutorService windowScheduler = Executors.newSingleThreadScheduledExecutor();
                windowScheduler.scheduleAtFixedRate(this::evaluateSlidingWindow, 3, 3, TimeUnit.SECONDS);

                while (running) {
                    WatchKey key;
                    try {
                        key = watchService.poll(500, TimeUnit.MILLISECONDS);
                    } catch (InterruptedException e) {
                        break;
                    } catch (ClosedWatchServiceException e) {
                        break;
                    }

                    if (key == null) continue;

                    Path dir = keyPathMap.get(key);
                    if (dir == null) {
                        key.reset();
                        continue;
                    }

                    for (WatchEvent<?> event : key.pollEvents()) {
                        WatchEvent.Kind<?> kind = event.kind();
                        if (kind == StandardWatchEventKinds.OVERFLOW) continue;

                        @SuppressWarnings("unchecked")
                        WatchEvent<Path> ev = (WatchEvent<Path>) event;
                        Path filename = ev.context();
                        Path child = dir.resolve(filename);

                        processFileEvent(kind, child);

                        // If directory created, register recursively
                        if (kind == StandardWatchEventKinds.ENTRY_CREATE && Files.isDirectory(child, LinkOption.NOFOLLOW_LINKS)) {
                            registerAll(child);
                        }
                    }

                    boolean valid = key.reset();
                    if (!valid) {
                        keyPathMap.remove(key);
                        if (keyPathMap.isEmpty()) break;
                    }
                }
                windowScheduler.shutdownNow();
            } catch (Exception e) {
                log.error("WatchSession error on folder {}: {}", folder.getFolderPath(), e.getMessage());
            }
        }

        private void registerAll(Path start) throws IOException {
            Files.walkFileTree(start, new SimpleFileVisitor<Path>() {
                @Override
                public FileVisitResult preVisitDirectory(Path dir, BasicFileAttributes attrs) throws IOException {
                    if (dir.getFileName() != null && dir.getFileName().toString().startsWith(".quarantine")) {
                        return FileVisitResult.SKIP_SUBTREE;
                    }
                    WatchKey key = dir.register(watchService,
                            StandardWatchEventKinds.ENTRY_CREATE,
                            StandardWatchEventKinds.ENTRY_MODIFY,
                            StandardWatchEventKinds.ENTRY_DELETE);
                    keyPathMap.put(key, dir);
                    return FileVisitResult.CONTINUE;
                }
            });
        }

        private void processFileEvent(WatchEvent.Kind<?> kind, Path file) {
            String fileName = file.getFileName().toString();
            eventCount.incrementAndGet();
            if (sampleFiles.size() < 10) {
                sampleFiles.add(fileName);
            }

            // Check Canary
            if (canaryTrapService.isCanaryFile(fileName)) {
                canaryHitFlag.set(1);
                canaryTrapService.tripCanary(folder, fileName, "UNKNOWN_ATTACKER");
            }

            // Check Suspicious Extension
            String lower = fileName.toLowerCase();
            if (SUSPICIOUS_EXTENSIONS.stream().anyMatch(lower::endsWith)) {
                suspiciousExtCount.incrementAndGet();
                renameCount.incrementAndGet();
            }

            // Calculate Entropy if regular file
            if (Files.isRegularFile(file)) {
                double entropy = entropyCalculator.calculateFileEntropy(file);
                entropyBuffer.add(entropy);
            }
        }

        private void evaluateSlidingWindow() {
            int events = eventCount.getAndSet(0);
            int renames = renameCount.getAndSet(0);
            int suspExt = suspiciousExtCount.getAndSet(0);
            int canaryHit = canaryHitFlag.getAndSet(0);

            List<Double> entropies = new ArrayList<>(entropyBuffer);
            entropyBuffer.clear();

            List<String> files = new ArrayList<>(sampleFiles);
            sampleFiles.clear();

            double meanEntropy = entropies.isEmpty() ? 3.5 : entropies.stream().mapToDouble(Double::doubleValue).average().orElse(3.5);
            double deltaEntropy = Math.max(0.0, meanEntropy - 3.5);
            double modRate = events / 3.0;
            double suspRatio = events > 0 ? (double) suspExt / events : 0.0;

            // Broadcast real-time telemetry point
            Map<String, Object> telemetryPoint = new HashMap<>();
            telemetryPoint.put("timestamp", ZonedDateTime.now().toString());
            telemetryPoint.put("folderId", folder.getId());
            telemetryPoint.put("folderAlias", folder.getAliasName());
            telemetryPoint.put("entropy", meanEntropy);
            telemetryPoint.put("modificationRate", modRate);
            telemetryPoint.put("isAnomaly", meanEntropy >= 7.2 || canaryHit == 1);
            notificationService.broadcastTelemetry(telemetryPoint);

            // If activity is notable, query AI service
            if (events > 0 || canaryHit == 1) {
                TelemetryPayload payload = TelemetryPayload.builder()
                        .entropyMean(meanEntropy)
                        .entropyDelta(deltaEntropy)
                        .modificationRate(modRate)
                        .massRenameCount(renames)
                        .suspiciousExtensionRatio(suspRatio)
                        .canaryTouched(canaryHit)
                        .fileTypeDiversityDrop(suspRatio > 0.5 ? 0.8 : 0.1)
                        .processCpuSpike(modRate > 15 ? 75.0 : 15.0)
                        .traversalDepthRate(modRate * 0.4)
                        .processId((int) ProcessHandle.current().pid())
                        .processName("suspicious_io_worker")
                        .folderPath(folder.getFolderPath())
                        .sampleFiles(files)
                        .build();

                PredictionResponse aiResult = aiServiceClient.predict(payload);
                if (aiResult != null && Boolean.TRUE.equals(aiResult.getIsRansomware())) {
                    mitigationService.handleRansomwareDetection(folder, payload, aiResult);
                }
            }
        }
    }
}
