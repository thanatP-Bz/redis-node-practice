const Redis = require("ioredis");

class SessionManager {
  constructor() {
    this.redis = new Redis({
      host: "localhost",
      port: 6379,
    });

    this.redis.on("connect", () => {
      console.log("✅ SessionManager connected to Redis");
    });

    this.redis.on("error", (err) => {
      console.error("❌ Redis error:", err);
    });
  }

  // Create a session (like after successful login)
  async createSession(sessionId, userData, expirationSeconds = 3600) {
    try {
      const sessionKey = `session:${sessionId}`;
      await this.redis.setex(
        sessionKey,
        expirationSeconds,
        JSON.stringify(userData),
      );
      console.log(`✅ Session created: ${sessionId}`);
      return true;
    } catch (error) {
      console.error("Error creating session:", error);
      return false;
    }
  }

  // Get session data (like checking if user is logged in)
  async getSession(sessionId) {
    try {
      const sessionKey = `session:${sessionId}`;
      const data = await this.redis.get(sessionKey);

      if (!data) {
        console.log(`❌ Session not found: ${sessionId}`);
        return null;
      }

      console.log(`✅ Session retrieved: ${sessionId}`);
      return JSON.parse(data);
    } catch (error) {
      console.error("Error getting session:", error);
      return null;
    }
  }

  // Delete session (like logout)
  async deleteSession(sessionId) {
    try {
      const sessionKey = `session:${sessionId}`;
      await this.redis.del(sessionKey);
      console.log(`✅ Session deleted: ${sessionId}`);
      return true;
    } catch (error) {
      console.error("Error deleting session:", error);
      return false;
    }
  }

  // Check how long until session expires
  async getSessionTTL(sessionId) {
    try {
      const sessionKey = `session:${sessionId}`;
      const ttl = await this.redis.ttl(sessionKey);

      if (ttl === -2) {
        console.log(`❌ Session doesn't exist: ${sessionId}`);
        return null;
      }

      console.log(`⏱️  Session expires in ${ttl} seconds`);
      return ttl;
    } catch (error) {
      console.error("Error checking TTL:", error);
      return null;
    }
  }

  // Close Redis connection
  async close() {
    await this.redis.quit();
    console.log("✅ SessionManager disconnected");
  }
}

// Test it!
async function test() {
  const sessionManager = new SessionManager();

  // Simulate a user logging in
  const userData = {
    userId: "12345",
    email: "benz@example.com",
    role: "developer",
  };

  // Create session (expires in 30 seconds for testing)
  await sessionManager.createSession("abc123", userData, 30);

  // Retrieve the session
  const session = await sessionManager.getSession("abc123");
  console.log("📦 Session data:", session);

  // Check expiration
  await sessionManager.getSessionTTL("abc123");

  // Simulate logout
  await sessionManager.deleteSession("abc123");

  // Try to get deleted session
  await sessionManager.getSession("abc123");

  // Close connection
  await sessionManager.close();
}

test();
