package com.cyberarmor.ransomguard;

import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import com.cyberarmor.ransomguard.repository.CanaryTrapRepository;
import com.cyberarmor.ransomguard.service.CanaryTrapService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mockito;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CanaryTrapServiceTest {

    @Test
    @DisplayName("Should detect canary file names accurately")
    void testIsCanaryFile() {
        CanaryTrapRepository mockRepo = Mockito.mock(CanaryTrapRepository.class);
        CanaryTrapService canaryService = new CanaryTrapService(mockRepo);

        assertTrue(canaryService.isCanaryFile(".canary_finance.xlsx"));
        assertTrue(canaryService.isCanaryFile("passwords_backup.canary"));
        assertTrue(canaryService.isCanaryFile("secret_canary_key.docx"));
        assertFalse(canaryService.isCanaryFile("standard_invoice.pdf"));
        assertFalse(canaryService.isCanaryFile("index.html"));
    }

    @Test
    @DisplayName("Should plant canary files in target monitored folder")
    void testDeployCanaries(@TempDir Path tempDir) throws IOException {
        CanaryTrapRepository mockRepo = Mockito.mock(CanaryTrapRepository.class);
        CanaryTrapService canaryService = new CanaryTrapService(mockRepo);

        MonitoredFolder folder = MonitoredFolder.builder()
                .id(1L)
                .folderPath(tempDir.toString())
                .aliasName("Test Temp Dir")
                .canaryEnabled(true)
                .build();

        canaryService.deployCanaries(folder);

        // Check if canary file was written
        Path canaryFile = tempDir.resolve(".canary_q4_financial_report.xlsx");
        assertTrue(Files.exists(canaryFile));
    }
}
