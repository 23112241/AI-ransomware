package com.cyberarmor.ransomguard.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

public class AIPredictionDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TelemetryPayload {
        @JsonProperty("entropy_mean")
        private Double entropyMean;

        @JsonProperty("entropy_delta")
        private Double entropyDelta;

        @JsonProperty("modification_rate")
        private Double modificationRate;

        @JsonProperty("mass_rename_count")
        private Integer massRenameCount;

        @JsonProperty("suspicious_extension_ratio")
        private Double suspiciousExtensionRatio;

        @JsonProperty("canary_touched")
        private Integer canaryTouched;

        @JsonProperty("file_type_diversity_drop")
        private Double fileTypeDiversityDrop;

        @JsonProperty("process_cpu_spike")
        private Double processCpuSpike;

        @JsonProperty("traversal_depth_rate")
        private Double traversalDepthRate;

        @JsonProperty("process_id")
        private Integer processId;

        @JsonProperty("process_name")
        private String processName;

        @JsonProperty("folder_path")
        private String folderPath;

        @JsonProperty("sample_files")
        private List<String> sampleFiles;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FeatureWeightDto {
        @JsonProperty("feature_name")
        private String featureName;

        @JsonProperty("observed_value")
        private Double observedValue;

        @JsonProperty("benign_baseline")
        private Double benignBaseline;

        @JsonProperty("importance_weight")
        private Double importanceWeight;

        @JsonProperty("contribution_score")
        private Double contributionScore;

        @JsonProperty("impact_level")
        private String impactLevel;

        @JsonProperty("explanation")
        private String explanation;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PredictionResponse {
        @JsonProperty("is_ransomware")
        private Boolean isRansomware;

        @JsonProperty("threat_level")
        private String threatLevel;

        @JsonProperty("confidence_score")
        private Double confidenceScore;

        @JsonProperty("anomaly_score")
        private Double anomalyScore;

        @JsonProperty("recommend_kill_process")
        private Boolean recommendKillProcess;

        @JsonProperty("recommend_isolate_folder")
        private Boolean recommendIsolateFolder;

        @JsonProperty("recommend_auto_recovery")
        private Boolean recommendAutoRecovery;

        @JsonProperty("primary_reasons")
        private List<String> primaryReasons;

        @JsonProperty("feature_weights")
        private List<FeatureWeightDto> featureWeights;

        @JsonProperty("model_version")
        private String modelVersion;

        @JsonProperty("evaluated_at")
        private String evaluatedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExplainResponse {
        @JsonProperty("is_ransomware")
        private Boolean isRansomware;

        @JsonProperty("threat_level")
        private String threatLevel;

        @JsonProperty("confidence_score")
        private Double confidenceScore;

        @JsonProperty("natural_language_summary")
        private String naturalLanguageSummary;

        @JsonProperty("feature_breakdown")
        private List<FeatureWeightDto> featureBreakdown;

        @JsonProperty("radar_chart_metrics")
        private Map<String, Double> radarChartMetrics;

        @JsonProperty("actionable_mitigation_steps")
        private List<String> actionableMitigationSteps;
    }
}
