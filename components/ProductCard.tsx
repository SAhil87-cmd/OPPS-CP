
import React from 'react';
import { Product } from '../types';
import StarRating from './StarRating';

interface ProductCardProps {
    product: Product;
    onSelect: (product: Product) => void;
    rating?: number;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect, rating }) => {
    return (
        <div 
            className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden transform hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
            onClick={() => onSelect(product)}
        >
            <div className="relative">
                <img className="w-full h-48 object-cover" src={product.imageUrl} alt={product.name} />
            </div>
            <div className="p-4 flex flex-col flex-grow">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-1 truncate">{product.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{product.category}</p>
                <div className="flex-grow"></div>
                <div className="flex justify-between items-center mt-4">
                    <p className="text-lg font-bold text-indigo-500 dark:text-indigo-400">${product.price.toFixed(2)}</p>
                    {rating !== undefined && <StarRating rating={rating} readonly={true} />}
                </div>
            </div>
        </div>
    );
};

export default ProductCard;
