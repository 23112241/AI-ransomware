package com.cyberarmor.ransomguard.exception;

import lombok.Getter;

@Getter
public class RansomwareAttackDetectedException extends RuntimeException {
    private final Long alertId;
    private final Double confidenceScore;
    private final String threatType;

    public RansomwareAttackDetectedException(String message, Long alertId, Double confidenceScore, String threatType) {
        super(message);
        this.alertId = alertId;
        this.confidenceScore = confidenceScore;
        this.threatType = threatType;
    }
}
