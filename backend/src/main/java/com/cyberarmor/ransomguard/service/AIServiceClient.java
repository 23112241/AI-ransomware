package com.cyberarmor.ransomguard.service;

import com.cyberarmor.ransomguard.dto.AIPredictionDto.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;

@Slf4j
@Service
public class AIServiceClient {

    private final RestTemplate restTemplate;

    @Value("${ransomguard.ai-service.url:http://localhost:8000}")
    private String aiServiceBaseUrl;

    public AIServiceClient(RestTemplateBuilder builder) {
        this.restTemplate = builder
                .setConnectTimeout(Duration.ofMillis(3000))
                .setReadTimeout(Duration.ofMillis(5000))
                .build();
    }

    /**
     * Calls Python FastAPI /api/v1/predict endpoint.
     */
    public PredictionResponse predict(TelemetryPayload payload) {
        try {
            String url = aiServiceBaseUrl + "/api/v1/predict";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<TelemetryPayload> request = new HttpEntity<>(payload, headers);

            ResponseEntity<PredictionResponse> response = restTemplate.postForEntity(url, request, PredictionResponse.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody();
            }
        } catch (Exception e) {
            log.warn("AI Microservice unreachable ({}), activating local heuristic fallback engine.", e.getMessage());
        }

        return evaluateLocalHeuristics(payload);
    }

    /**
     * Calls Python FastAPI /api/v1/explain endpoint.
     */
    public ExplainResponse explain(TelemetryPayload payload) {
        try {
            String url = aiServiceBaseUrl + "/api/v1/explain";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<TelemetryPayload> request = new HttpEntity<>(payload, headers);

            ResponseEntity<ExplainResponse> response = restTemplate.postForEntity(url, request, ExplainResponse.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody();
            }
        } catch (Exception e) {
            log.warn("AI Microservice explain call unreachable: {}", e.getMessage());
        }

        PredictionResponse fallbackPred = evaluateLocalHeuristics(payload);
        return ExplainResponse.builder()
                .isRansomware(fallbackPred.getIsRansomware())
                .threatLevel(fallbackPred.getThreatLevel())
                .confidenceScore(fallbackPred.getConfidenceScore())
                .naturalLanguageSummary("Local heuristic analysis: " + String.join("; ", fallbackPred.getPrimaryReasons()))
                .featureBreakdown(fallbackPred.getFeatureWeights())
                .radarChartMetrics(Collections.emptyMap())
                .actionableMitigationSteps(List.of("Isolate affected directory", "Verify process integrity"))
                .build();
    }

    /**
     * Local resilient heuristic engine used if AI microservice is disconnected.
     */
    private PredictionResponse evaluateLocalHeuristics(TelemetryPayload payload) {
        boolean isCanaryTripped = payload.getCanaryTouched() != null && payload.getCanaryTouched() == 1;
        double entropy = payload.getEntropyMean() != null ? payload.getEntropyMean() : 0.0;
        double delta = payload.getEntropyDelta() != null ? payload.getEntropyDelta() : 0.0;
        double rate = payload.getModificationRate() != null ? payload.getModificationRate() : 0.0;
        int renames = payload.getMassRenameCount() != null ? payload.getMassRenameCount() : 0;
        double extRatio = payload.getSuspiciousExtensionRatio() != null ? payload.getSuspiciousExtensionRatio() : 0.0;

        boolean isRansomware = false;
        String threatLevel = "LOW";
        double confidence = 0.15;
        List<String> reasons = new ArrayList<>();

        if (isCanaryTripped) {
            isRansomware = true;
            threatLevel = "CRITICAL";
            confidence = 0.99;
            reasons.add("CRITICAL: Planted Canary honeypot file was modified or deleted.");
        } else if (entropy >= 7.5 && delta >= 2.0 && rate >= 15.0) {
            isRansomware = true;
            threatLevel = "CRITICAL";
            confidence = 0.95;
            reasons.add("Cryptographic burst detected: High Shannon entropy (" + String.format("%.2f", entropy) + ") at " + rate + " ops/sec.");
        } else if (renames >= 8 || extRatio >= 0.5) {
            isRansomware = true;
            threatLevel = "HIGH";
            confidence = 0.82;
            reasons.add("Mass extension change and rename pattern identified (" + renames + " renames).");
        } else if (entropy >= 7.0 || rate >= 20.0) {
            threatLevel = "ELEVATED";
            confidence = 0.50;
            reasons.add("Elevated file activity or moderate entropy increase observed.");
        } else {
            reasons.add("Activity is within standard operating parameters.");
        }

        return PredictionResponse.builder()
                .isRansomware(isRansomware)
                .threatLevel(threatLevel)
                .confidenceScore(confidence)
                .anomalyScore(isRansomware ? 0.90 : 0.10)
                .recommendKillProcess(isRansomware)
                .recommendIsolateFolder(isRansomware)
                .recommendAutoRecovery(isRansomware)
                .primaryReasons(reasons)
                .featureWeights(new ArrayList<>())
                .modelVersion("Heuristic-Fallback-v1")
                .evaluatedAt(ZonedDateTime.now().toString())
                .build();
    }
}
