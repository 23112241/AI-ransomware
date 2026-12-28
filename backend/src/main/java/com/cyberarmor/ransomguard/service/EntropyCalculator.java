package com.cyberarmor.ransomguard.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;

@Slf4j
@Service
public class EntropyCalculator {

    private static final int MAX_BUFFER_SIZE = 1024 * 1024; // 1 MB sample window

    /**
     * Computes the byte-level Shannon Entropy of a given byte array:
     * H(X) = - SUM( P(xi) * log2(P(xi)) )
     * Returns a float between 0.0 (uniform byte content) and 8.0 (pure random/encrypted payload).
     */
    public double calculateEntropy(byte[] data) {
        if (data == null || data.length == 0) {
            return 0.0;
        }

        int[] frequency = new int[256];
        for (byte b : data) {
            frequency[b & 0xFF]++;
        }

        double entropy = 0.0;
        int length = data.length;
        double log2 = Math.log(2.0);

        for (int count : frequency) {
            if (count > 0) {
                double probability = (double) count / length;
                entropy -= probability * (Math.log(probability) / log2);
            }
        }

        // Clip to numerical safety bounds [0.0, 8.0]
        return Math.max(0.0, Math.min(8.0, entropy));
    }

    /**
     * Calculates the Shannon Entropy of a file on disk.
     */
    public double calculateFileEntropy(Path filePath) {
        if (!Files.exists(filePath) || !Files.isRegularFile(filePath)) {
            return 0.0;
        }

        try {
            long fileSize = Files.size(filePath);
            if (fileSize == 0) {
                return 0.0;
            }

            int bytesToRead = (int) Math.min(fileSize, MAX_BUFFER_SIZE);
            byte[] buffer = new byte[bytesToRead];

            try (InputStream is = Files.newInputStream(filePath)) {
                int bytesRead = is.read(buffer, 0, bytesToRead);
                if (bytesRead <= 0) {
                    return 0.0;
                }
                if (bytesRead < bytesToRead) {
                    byte[] exactBuffer = new byte[bytesRead];
                    System.arraycopy(buffer, 0, exactBuffer, 0, bytesRead);
                    return calculateEntropy(exactBuffer);
                }
                return calculateEntropy(buffer);
            }
        } catch (Exception e) {
            log.warn("Could not calculate entropy for file {}: {}", filePath, e.getMessage());
            return 0.0;
        }
    }

    /**
     * Computes the positive delta in entropy between before and after modification.
     */
    public double calculateEntropyDelta(double originalEntropy, double newEntropy) {
        return Math.max(0.0, newEntropy - originalEntropy);
    }
}
