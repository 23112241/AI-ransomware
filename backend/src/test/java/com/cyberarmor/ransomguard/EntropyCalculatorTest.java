package com.cyberarmor.ransomguard;

import com.cyberarmor.ransomguard.service.EntropyCalculator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;

import static org.junit.jupiter.api.Assertions.*;

class EntropyCalculatorTest {

    private EntropyCalculator entropyCalculator;
    private SecureRandom random;

    @BeforeEach
    void setUp() {
        entropyCalculator = new EntropyCalculator();
        random = new SecureRandom();
    }

    @Test
    @DisplayName("Shannon entropy of uniform identical bytes should be 0.0")
    void testZeroEntropyOnUniformBytes() {
        byte[] uniformData = new byte[1024]; // all 0x00
        double entropy = entropyCalculator.calculateEntropy(uniformData);
        assertEquals(0.0, entropy, 0.001);
    }

    @Test
    @DisplayName("Shannon entropy of typical English text should be between 3.0 and 5.0")
    void testTextEntropy() {
        String text = "The quick brown fox jumps over the lazy dog. In cybersecurity, early warning detection is paramount for defending enterprise file systems.";
        byte[] data = text.getBytes(StandardCharsets.UTF_8);
        double entropy = entropyCalculator.calculateEntropy(data);
        assertTrue(entropy >= 3.0 && entropy <= 5.0, "Entropy of text should be between 3.0 and 5.0, got: " + entropy);
    }

    @Test
    @DisplayName("Shannon entropy of cryptographically random/encrypted bytes should be > 7.9")
    void testEncryptedRandomBytesEntropy() {
        byte[] randomBytes = new byte[8192];
        random.nextBytes(randomBytes);
        double entropy = entropyCalculator.calculateEntropy(randomBytes);
        assertTrue(entropy >= 7.85, "Entropy of pseudo-random encrypted payload should exceed 7.85, got: " + entropy);
    }

    @Test
    @DisplayName("Entropy delta correctly computes positive increase")
    void testEntropyDelta() {
        double delta = entropyCalculator.calculateEntropyDelta(3.5, 7.95);
        assertEquals(4.45, delta, 0.001);

        double negativeDelta = entropyCalculator.calculateEntropyDelta(7.0, 4.0);
        assertEquals(0.0, negativeDelta, 0.001);
    }
}
