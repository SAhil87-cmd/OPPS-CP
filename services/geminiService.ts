
import { GoogleGenAI, Type } from '@google/genai';
import { Product, User } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const productSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING, description: "A unique identifier, e.g., 'prod-1'" },
      name: { type: Type.STRING },
      description: { type: Type.STRING },
      category: { type: Type.STRING, description: "e.g., Electronics, Books, Home Goods" },
      price: { type: Type.NUMBER },
      attributes: {
        type: Type.OBJECT,
        properties: {
            material: { type: Type.STRING, description: "e.g., 'Cotton', 'Stainless Steel'" },
            color: { type: Type.STRING, description: "e.g., 'Red', 'Midnight Blue'"},
            brand: { type: Type.STRING, description: "e.g., 'Apple', 'Sony'" }
        },
      }
    },
    required: ['id', 'name', 'description', 'category', 'price', 'attributes']
  }
};

const userSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            id: { type: Type.STRING, description: "A unique identifier, e.g., 'user-1'" },
            name: { type: Type.STRING },
            ratings: { 
                type: Type.OBJECT,
                description: "An object where keys are product IDs and values are ratings from 1 to 5"
            }
        },
        required: ['id', 'name', 'ratings']
    }
};


export const generateInitialData = async (): Promise<{ users: User[]; products: Product[] }> => {
    try {
        // Generate Products
        const productResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: "Generate a diverse list of 20 realistic products for an e-commerce store. Include various categories like electronics, clothing, home goods, and books. Make the descriptions appealing.",
            config: {
                responseMimeType: "application/json",
                responseSchema: productSchema,
            },
        });

        let products: Product[] = JSON.parse(productResponse.text);
        // Add placeholder images
        products = products.map((p, index) => ({ ...p, imageUrl: `https://picsum.photos/seed/${p.id}/400/300` }));
        
        const productIds = products.map(p => p.id);

        // Generate Users
        const userPrompt = `Generate 5 users. For each user, create a ratings object for some of the following product IDs: ${productIds.join(', ')}. Each rating should be a number between 1 and 5. Give each user a distinct taste profile. For example, one user might love electronics, another might prefer books and home goods. Ensure at least 5-10 ratings per user.`;

        const userResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: userPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: userSchema,
            },
        });
        
        let users: User[] = JSON.parse(userResponse.text);

        // Data cleaning: Ensure ratings are numbers and within 1-5, and product IDs are valid
        users = users.map(user => {
            const cleanedRatings: { [productId: string]: number } = {};
            for (const productId in user.ratings) {
                if(productIds.includes(productId)) {
                    const rating = Math.round(Number(user.ratings[productId]));
                    if (!isNaN(rating) && rating >= 1 && rating <= 5) {
                        cleanedRatings[productId] = rating;
                    }
                }
            }
            return { ...user, ratings: cleanedRatings };
        });

        return { users, products };

    } catch (error) {
        console.error("Error generating data with Gemini:", error);
        throw error;
    }
};
