
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { User, Product, RecommendationStrategy, CartItem } from './types';
import { generateInitialData } from './services/geminiService';
import { RecommendationEngine } from './services/recommendationService';
import Header from './components/Header';
import ProductCard from './components/ProductCard';
import StarRating from './components/StarRating';
import LoadingSpinner from './components/LoadingSpinner';
import { CartIcon, BackIcon, UserIcon, AILogo } from './components/Icon';

const App: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [recommendations, setRecommendations] = useState<Product[]>([]);
    const [cart, setCart] = useState<CartItem[]>([]);
    
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [strategy, setStrategy] = useState<RecommendationStrategy>(RecommendationStrategy.CONTENT_BASED);

    const recommendationEngine = useMemo(() => {
        if (products.length > 0 && users.length > 0) {
            return new RecommendationEngine(products, users);
        }
        return null;
    }, [products, users]);

    const loadData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const { users: newUsers, products: newProducts } = await generateInitialData();
            setUsers(newUsers);
            setProducts(newProducts);
            setCurrentUser(newUsers[0]);
        } catch (e) {
            console.error(e);
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            if (errorMessage.includes('API key')) {
                setError('Could not connect to the generative AI model. Please ensure your API key is configured correctly.');
            } else {
                setError(`Failed to generate initial data: ${errorMessage}`);
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (currentUser && recommendationEngine) {
            const recs = recommendationEngine.getRecommendations(currentUser, strategy);
            setRecommendations(recs);
        }
    }, [currentUser, recommendationEngine, strategy]);
    
    const handleRateProduct = (productId: string, rating: number) => {
        if (!currentUser) return;

        const updatedUser = {
            ...currentUser,
            ratings: { ...currentUser.ratings, [productId]: rating },
        };

        setCurrentUser(updatedUser);
        setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u));
    };

    const handleAddToCart = (product: Product) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.product.id === product.id);
            if (existingItem) {
                return prevCart.map(item =>
                    item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
                );
            }
            return [...prevCart, { product, quantity: 1 }];
        });
    };
    
    const renderProductDetail = () => {
        if (!selectedProduct || !currentUser) return null;
        const currentUserRating = currentUser.ratings[selectedProduct.id] || 0;

        return (
            <div className="container mx-auto p-4 md:p-8">
                <button
                    onClick={() => setSelectedProduct(null)}
                    className="flex items-center gap-2 mb-6 text-indigo-500 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-semibold transition-colors"
                >
                    <BackIcon />
                    Back to Products
                </button>
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden md:flex">
                    <div className="md:w-1/2">
                        <img src={selectedProduct.imageUrl} alt={selectedProduct.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-6 md:p-8 md:w-1/2 flex flex-col">
                        <h1 className="text-3xl md:text-4xl font-bold text-gray-800 dark:text-white mb-2">{selectedProduct.name}</h1>
                        <p className="text-lg text-indigo-500 dark:text-indigo-400 font-semibold mb-4">${selectedProduct.price.toFixed(2)}</p>
                        <p className="text-gray-600 dark:text-gray-300 mb-6 flex-grow">{selectedProduct.description}</p>
                        <div className="mb-6">
                            <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-2">Rate this product</h3>
                            <StarRating rating={currentUserRating} onRate={(rating) => handleRateProduct(selectedProduct.id, rating)} />
                        </div>
                         <button
                            onClick={() => handleAddToCart(selectedProduct)}
                            className="w-full bg-indigo-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-indigo-700 transition-all duration-300 flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                        >
                            <CartIcon />
                            Add to Cart
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const renderDashboard = () => {
        if (!currentUser) return null;
        
        const ratedProducts = products
            .filter(p => currentUser.ratings[p.id])
            .sort((a, b) => currentUser.ratings[b.id] - currentUser.ratings[a.id]);

        return (
            <div className="container mx-auto p-4 md:p-8">
                <div className="mb-8">
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white mb-4">Hello, {currentUser.name}!</h2>
                    <p className="text-gray-600 dark:text-gray-400">Here are product recommendations based on your ratings.</p>
                </div>
                
                {recommendations.length > 0 && (
                    <div className="mb-12">
                         <div className="flex flex-col sm:flex-row justify-between items-baseline mb-4">
                            <h3 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-white">Recommended For You</h3>
                             <div className="flex items-center gap-4 mt-2 sm:mt-0">
                                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Engine:</span>
                                <select 
                                    value={strategy} 
                                    onChange={(e) => setStrategy(e.target.value as RecommendationStrategy)}
                                    className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-indigo-500 dark:focus:border-indigo-500"
                                >
                                    <option value={RecommendationStrategy.CONTENT_BASED}>Content-Based</option>
                                    <option value={RecommendationStrategy.COLLABORATIVE_FILTERING}>Collaborative</option>
                                </select>
                             </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {recommendations.map(product => (
                                <ProductCard key={product.id} product={product} onSelect={setSelectedProduct} />
                            ))}
                        </div>
                    </div>
                )}

                {ratedProducts.length > 0 && (
                     <div className="mb-12">
                        <h3 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-white mb-4">Your Rated Products</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {ratedProducts.map(product => (
                                <ProductCard key={product.id} product={product} onSelect={setSelectedProduct} rating={currentUser.ratings[product.id]} />
                            ))}
                        </div>
                    </div>
                )}
                
                <div className="border-t border-gray-200 dark:border-gray-700 pt-8">
                    <h3 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-white mb-4">All Products</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {products.map(product => (
                            <ProductCard key={product.id} product={product} onSelect={setSelectedProduct} rating={currentUser.ratings[product.id]} />
                        ))}
                    </div>
                </div>
            </div>
        );
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-white">
                <AILogo />
                <LoadingSpinner />
                <p className="text-xl font-semibold mt-4">Generating Products & Users with AI...</p>
                <p className="text-gray-500 dark:text-gray-400 mt-2">This may take a moment.</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-red-50 dark:bg-gray-900 p-4">
                <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl text-center max-w-lg">
                    <h2 className="text-2xl font-bold text-red-600 dark:text-red-500 mb-4">An Error Occurred</h2>
                    <p className="text-gray-600 dark:text-gray-300 mb-6">{error}</p>
                    <button
                        onClick={loadData}
                        className="bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }
    
    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans">
             <Header
                currentUser={currentUser}
                users={users}
                onSwitchUser={setCurrentUser}
                cartItemCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
            />
            <main>
                {selectedProduct ? renderProductDetail() : renderDashboard()}
            </main>
        </div>
    );
};

export default App;
