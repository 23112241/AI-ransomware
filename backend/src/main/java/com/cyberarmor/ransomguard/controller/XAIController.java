package com.cyberarmor.ransomguard.controller;

import com.cyberarmor.ransomguard.dto.AIPredictionDto.*;
import com.cyberarmor.ransomguard.service.AIServiceClient;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/xai")
@RequiredArgsConstructor
@Tag(name = "Explainable AI (XAI)", description = "Detailed feature attribution, SHAP contributions, and natural language threat justification")
public class XAIController {

    private final AIServiceClient aiServiceClient;

    @PostMapping("/explain")
    @Operation(summary = "Explain why a behavioral pattern is classified as ransomware")
    public ResponseEntity<ExplainResponse> explainTelemetry(@RequestBody TelemetryPayload payload) {
        return ResponseEntity.ok(aiServiceClient.explain(payload));
    }

    @PostMapping("/predict")
    @Operation(summary = "Evaluate behavioral telemetry through AI microservice")
    public ResponseEntity<PredictionResponse> predictTelemetry(@RequestBody TelemetryPayload payload) {
        return ResponseEntity.ok(aiServiceClient.predict(payload));
    }
}
