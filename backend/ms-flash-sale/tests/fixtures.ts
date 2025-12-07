const fixtureRedis = {
    flashSaleItemStockExist: "{\"id\":\"flash-item-001\",\"image\":\"https://example.com/product.jpg\",\"name\":\"Premium Wireless Headphones\",\"description\":\"High-quality noise-canceling headphones with 30-hour battery life\",\"salePrice\":99.99,\"price\":599.99,\"quantity\":100,\"status\": \"ACTIVE\",\"timeStart\":\"2025-12-06T00:00:00.000Z\",\"timeEnd\": \"2025-12-08T10:00:00.000Z\"}",
    flashSaleItemStockEmpty: "{\"id\":\"flash-item-001\",\"image\":\"https://example.com/product.jpg\",\"name\":\"Premium Wireless Headphones\",\"description\":\"High-quality noise-canceling headphones with 30-hour battery life\",\"salePrice\":99.99,\"price\":599.99,\"quantity\":0,\"status\": \"ACTIVE\",\"timeStart\":\"2025-12-06T00:00:00.000Z\",\"timeEnd\": \"2025-12-08T10:00:00.000Z\"}",
    userExistNoPurchase: 'NONE',
    userExistPurchaseSuccess: 'SUCCESS',
} 

export {
    fixtureRedis
}