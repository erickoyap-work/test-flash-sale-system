const fixtureRedis = {
    flashSaleItemStockExist: "{\"id\":\"flash-item-001\",\"image\":\"https://example.com/product.jpg\",\"name\":\"Premium Wireless Headphones\",\"description\":\"High-quality noise-canceling headphones with 30-hour battery life\",\"salePrice\":99.99,\"price\":599.99,\"quantity\":100}",
    flashSaleItemStockEmpty: "{\"id\":\"flash-item-001\",\"image\":\"https://example.com/product.jpg\",\"name\":\"Premium Wireless Headphones\",\"description\":\"High-quality noise-canceling headphones with 30-hour battery life\",\"salePrice\":99.99,\"price\":599.99,\"quantity\":0}",
    userExistNoPurchase: 'NONE',
    userExistPurchaseSuccess: 'SUCCESS',
} 

export {
    fixtureRedis
}