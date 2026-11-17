import OpenAI from 'openai';
import fs from 'fs';

// Manually extract the key from .env.local for testing in Node
try {
  const envFile = fs.readFileSync('.env.local', 'utf8');
  const match = envFile.match(/VITE_OPENAI_API_KEY=(.+)/);
  
  if (!match || match[1] === 'your_openai_api_key_here' || match[1].trim() === '') {
    console.error("❌ ERROR: Please replace 'your_openai_api_key_here' in .env.local with your real API key.");
    process.exit(1);
  }

  const apiKey = match[1].trim();
  const openai = new OpenAI({ apiKey });

  console.log("🔄 Connecting to OpenAI...");
  
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "Say 'Hello! The SmartLab API connection is working!'" }]
  });

  console.log("✅ SUCCESS! Agent responded with:");
  console.log(`"${response.choices[0].message.content}"`);

} catch (error) {
  console.error("❌ FAILED to connect:", error.message);
}
