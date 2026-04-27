
import { GoogleGenAI } from "@google/genai";
import { UserProfile, FoodLog } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function identifyFoodFromImage(base64: string, lang: 'en' | 'tr' = 'en') {
  const prompt = lang === 'tr' 
    ? "Bu görseldeki yemeği tanımla. JSON formatında şu anahtarlarla yanıt ver: name (yemek adı), calories (yaklaşık kalori), protein (g), carbs (g), fats (g). Sadece JSON döndür."
    : "Identify the food in this image. Return data in JSON format: name, calories, protein, carbs, fats. Return ONLY the JSON object.";

  const base64Data = base64.split(',')[1] || base64;
  
  const result = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          { inlineData: { data: base64Data, mimeType: "image/jpeg" } }
        ]
      }
    ]
  });

  const text = result.text || "{}";
  const cleanJson = text.replace(/```json|```/g, "").trim();
  return JSON.parse(cleanJson);
}

export async function getAIAdvice(
  messages: {sender: 'user' | 'bot', text: string}[], 
  profile: UserProfile, 
  logs: FoodLog[],
  onChunk?: (text: string) => void
) {
  const context = `
    User Profile: Age ${profile.age}, ${profile.gender}, ${profile.height}cm, ${profile.weight}kg. 
    Goal: ${profile.goalType}. 
    Daily Target: ${profile.dailyCalorieTarget} kcal.
    Today's Logs: ${logs.map(l => `${l.name} (${l.calories} kcal)`).join(', ')}.
    Current Language: ${profile.language}.
    Please respond in ${profile.language === 'tr' ? 'Turkish' : 'English'}.
    You are Aura, a friendly and professional AI health coach. Give brief, actionable advice. Max 200 characters.
    You have access to Google Search. You must use it if the user asks for up-to-date information, recipes, or facts.
  `;

  // Filter messages to format them correctly for Gemini
  // The first message in the array is from the 'bot' (welcome message), which is fine. we can map 'user' to 'user' and 'bot' to 'model'
  const history = messages.slice(0, -1).map(m => ({
    role: m.sender === 'bot' ? 'model' : 'user',
    parts: [{ text: m.text }]
  }));
  const lastMessage = messages[messages.length - 1].text;
  
  if (onChunk) {
    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: context,
        tools: [{ googleSearch: {} }]
      },
      contents: [
        ...history,
        {
          role: "user",
          parts: [{ text: lastMessage }]
        }
      ]
    });
    
    let fullResponse = "";
    for await (const chunk of stream) {
      if (chunk.text) {
        fullResponse += chunk.text;
        onChunk(fullResponse);
      }
    }
    return fullResponse;
  } else {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: context,
        tools: [{ googleSearch: {} }]
      },
      contents: [
        ...history,
        {
          role: "user",
          parts: [{ text: lastMessage }]
        }
      ]
    });
    
    return result.text || "";
  }
}
