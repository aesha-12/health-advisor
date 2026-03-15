import { GoogleGenerativeAI } from "@google/generative-ai";

// TODO: Replace with your API Key from https://aistudio.google.com/app/apikey
const API_KEY = "AIzaSyAWFouSxNV9AfGHTnE4UAaslSkgXm96w6U"; 
const genAI = new GoogleGenerativeAI(API_KEY);

export async function analyzeMeal(imageFile) {
  // Using gemini-2.0-flash which supports vision/image analysis
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  // Convert file to Base64
  const base64Data = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result.split(',')[1]);
    reader.readAsDataURL(imageFile);
  });

  const prompt = `
    Analyze this food image. Identify the meal.
    Estimate the calories.
    Assess the health risk for a diabetic person (Low/Medium/High).
    Return ONLY a JSON object like this:
    {
      "food_name": "string",
      "calories": number,
      "risk_level": "string",
      "advice": "string"
    }
    Make sure to return valid JSON only, no additional text.
  `;

  const result = await model.generateContent([
    prompt,
    { inlineData: { data: base64Data, mimeType: imageFile.type } }
  ]);

  const response = await result.response;
  const text = response.text();
  
  // Clean up result to ensure it's valid JSON
  const cleanText = text.replace(/```json|```|```javascript/g, "").trim();
  return JSON.parse(cleanText);
}