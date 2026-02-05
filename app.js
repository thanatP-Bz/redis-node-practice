const Redis = require("ioredis");

class RateLimiter {
  constructor() {
    this.redis = new Redis({
      host: "localhost",
      port: 6379,
    });

    this.redis.on("connect", () => {
      console.log("✅ RateLimiter connected to Redis\n");
    });
  }

  // Check if IP is allowed to make request
  async checkRateLimit(ip, maxAttempts = 5, windowSeconds = 60) {
    try {
      const key = `ratelimit:${ip}`;

      // Get current attempt count
      const attempts = await this.redis.get(key);
      const currentAttempts = attempts ? parseInt(attempts) : 0;

      // Check if blocked
      if (currentAttempts >= maxAttempts) {
        const ttl = await this.redis.ttl(key);
        console.log(
          `❌ BLOCKED! IP: ${ip} - Too many attempts. Try again in ${ttl} seconds`,
        );
        return { allowed: false, attemptsLeft: 0, resetIn: ttl };
      }

      // Increment attempt count
      const newAttempts = await this.redis.incr(key);

      // Set expiration on first attempt
      if (newAttempts === 1) {
        await this.redis.expire(key, windowSeconds);
      }

      const attemptsLeft = maxAttempts - newAttempts;
      const ttl = await this.redis.ttl(key);

      console.log(
        `✅ ALLOWED - IP: ${ip} - Attempts: ${newAttempts}/${maxAttempts} - Resets in: ${ttl}s - Remaining: ${attemptsLeft}`,
      );

      return {
        allowed: true,
        attemptsLeft,
        resetIn: ttl,
        currentAttempts: newAttempts,
      };
    } catch (error) {
      console.error("Error checking rate limit:", error);
      return { allowed: true, attemptsLeft: maxAttempts }; // Fail open
    }
  }

  // Reset rate limit for an IP (admin function)
  async resetRateLimit(ip) {
    const key = `ratelimit:${ip}`;
    await this.redis.del(key);
    console.log(`🔄 Rate limit reset for IP: ${ip}\n`);
  }

  async close() {
    await this.redis.quit();
    console.log("\n✅ RateLimiter disconnected");
  }
}

// Simulate rapid login attempts!
async function simulateLoginAttacks() {
  const limiter = new RateLimiter();

  console.log("🔥 SIMULATING RAPID LOGIN ATTEMPTS 🔥\n");
  console.log("Max attempts: 5 per 30 seconds\n");
  console.log("━".repeat(80) + "\n");

  const attackerIP = "192.168.1.100";
  const normalUserIP = "10.0.0.50";

  // Scenario 1: Attacker tries 8 times rapidly
  console.log("📍 SCENARIO 1: Hacker attempts brute force attack\n");

  for (let i = 1; i <= 8; i++) {
    console.log(`Attempt #${i}:`);
    await limiter.checkRateLimit(attackerIP, 5, 30);
    console.log("");
    await sleep(500); // Small delay to see output clearly
  }

  console.log("━".repeat(80) + "\n");

  // Scenario 2: Normal user tries to login (should work fine)
  console.log("📍 SCENARIO 2: Normal user tries to login\n");

  console.log("Normal user attempt:");
  await limiter.checkRateLimit(normalUserIP, 5, 30);
  console.log("");

  console.log("━".repeat(80) + "\n");

  // Scenario 3: Reset the attacker's rate limit (admin action)
  console.log("📍 SCENARIO 3: Admin resets attacker rate limit\n");
  await limiter.resetRateLimit(attackerIP);

  // Now attacker can try again
  console.log("Attacker tries again after reset:");
  await limiter.checkRateLimit(attackerIP, 5, 30);
  console.log("");

  console.log("━".repeat(80) + "\n");

  // Scenario 4: Show multiple IPs at once
  console.log("📍 SCENARIO 4: Multiple users hitting the server\n");

  const ips = ["203.0.113.1", "203.0.113.2", "203.0.113.3"];

  for (const ip of ips) {
    console.log(`User from ${ip}:`);
    await limiter.checkRateLimit(ip, 5, 30);
    console.log("");
    await sleep(300);
  }

  await limiter.close();
}

// Helper function to add delay
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Run the simulation!
simulateLoginAttacks();
