
import { Product, User, RecommendationStrategy } from '../types';

// --- Vectorization and Similarity ---

// Creates a vocabulary from all product text fields
const createVocabulary = (products: Product[]): Map<string, number> => {
    const wordSet = new Set<string>();
    products.forEach(product => {
        const text = `${product.name} ${product.description} ${product.category} ${Object.values(product.attributes).join(' ')}`;
        text.toLowerCase().split(/\s+/).forEach(word => wordSet.add(word));
    });
    return new Map(Array.from(wordSet).map((word, i) => [word, i]));
};

// Converts a product into a TF-IDF-like numerical vector
const vectorizeProduct = (product: Product, vocabulary: Map<string, number>): number[] => {
    const vector = new Array(vocabulary.size).fill(0);
    const text = `${product.name} ${product.description} ${product.category} ${Object.values(product.attributes).join(' ')}`;
    const words = text.toLowerCase().split(/\s+/);
    const wordCount = new Map<string, number>();

    words.forEach(word => {
        wordCount.set(word, (wordCount.get(word) || 0) + 1);
    });

    wordCount.forEach((count, word) => {
        if (vocabulary.has(word)) {
            vector[vocabulary.get(word)!] = count / words.length; // Simple Term Frequency
        }
    });

    return vector;
};

const cosineSimilarity = (vecA: number[], vecB: number[]): number => {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    const divisor = Math.sqrt(normA) * Math.sqrt(normB);
    return divisor === 0 ? 0 : dotProduct / divisor;
};


// --- Recommendation Model Implementations ---

abstract class RecommendationModel {
    constructor(protected products: Product[], protected users: User[]) {}
    abstract getRecommendations(user: User): Product[];
}

class ContentBasedFiltering extends RecommendationModel {
    private vocabulary: Map<string, number>;
    private productVectors: Map<string, number[]>;

    constructor(products: Product[], users: User[]) {
        super(products, users);
        this.vocabulary = createVocabulary(products);
        this.productVectors = new Map(
            products.map(p => [p.id, vectorizeProduct(p, this.vocabulary)])
        );
    }

    getRecommendations(user: User): Product[] {
        const userRatings = user.ratings;
        const highlyRatedProductIds = Object.keys(userRatings).filter(id => userRatings[id] >= 4);

        if (highlyRatedProductIds.length === 0) {
            return []; // No basis for recommendation
        }

        const recommendations = new Map<string, { score: number; count: number }>();

        // For each product the user hasn't rated...
        this.products.forEach(product => {
            if (userRatings[product.id]) return; // Skip already rated products

            const productVector = this.productVectors.get(product.id);
            if (!productVector) return;

            // ...calculate its similarity to the user's highly-rated items
            highlyRatedProductIds.forEach(ratedId => {
                const ratedVector = this.productVectors.get(ratedId);
                if (ratedVector) {
                    const similarity = cosineSimilarity(productVector, ratedVector);
                    const current = recommendations.get(product.id) || { score: 0, count: 0 };
                    recommendations.set(product.id, {
                        score: current.score + similarity,
                        count: current.count + 1,
                    });
                }
            });
        });

        const sortedRecs = Array.from(recommendations.entries())
            .map(([productId, data]) => ({
                productId,
                avgScore: data.score / data.count,
            }))
            .sort((a, b) => b.avgScore - a.avgScore)
            .slice(0, 10);

        return sortedRecs.map(rec => this.products.find(p => p.id === rec.productId)!);
    }
}

class CollaborativeFiltering extends RecommendationModel {
    getRecommendations(user: User): Product[] {
        const similarUsers = this.findSimilarUsers(user);
        if (similarUsers.length === 0) return [];
        
        const recommendations = new Map<string, number>();
        const userRatedProductIds = new Set(Object.keys(user.ratings));

        similarUsers.forEach(similarUser => {
            Object.keys(similarUser.ratings).forEach(productId => {
                // If the current user hasn't rated this product and the similar user rated it highly
                if (!userRatedProductIds.has(productId) && similarUser.ratings[productId] >= 4) {
                    recommendations.set(productId, (recommendations.get(productId) || 0) + 1);
                }
            });
        });
        
        const sortedRecs = Array.from(recommendations.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);

        return sortedRecs.map(rec => this.products.find(p => p.id === rec[0])!).filter(Boolean);
    }
    
    private findSimilarUsers(targetUser: User): User[] {
        const similarities: { user: User; score: number }[] = [];

        this.users.forEach(otherUser => {
            if (otherUser.id === targetUser.id) return;

            const commonProducts = Object.keys(targetUser.ratings)
                .filter(productId => otherUser.ratings[productId]);
            
            if (commonProducts.length < 2) return; // Need some overlap

            let score = 0;
            commonProducts.forEach(productId => {
                score += Math.abs(targetUser.ratings[productId] - otherUser.ratings[productId]);
            });

            const avgDifference = score / commonProducts.length;
            // Lower difference means more similar
            similarities.push({ user: otherUser, score: 1 / (1 + avgDifference) });
        });

        return similarities.sort((a, b) => b.score - a.score).slice(0, 5).map(s => s.user);
    }
}


// --- Main Engine ---

export class RecommendationEngine {
    private models: Map<RecommendationStrategy, RecommendationModel>;

    constructor(products: Product[], users: User[]) {
        this.models = new Map();
        this.models.set(RecommendationStrategy.CONTENT_BASED, new ContentBasedFiltering(products, users));
        this.models.set(RecommendationStrategy.COLLABORATIVE_FILTERING, new CollaborativeFiltering(products, users));
    }

    public getRecommendations(user: User, strategy: RecommendationStrategy): Product[] {
        const model = this.models.get(strategy);
        if (!model) {
            throw new Error(`Strategy ${strategy} not implemented.`);
        }
        return model.getRecommendations(user);
    }
}
