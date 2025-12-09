const fixtureRedis = {
    flashSaleItemStockExist: "{\"id\":\"flash-item-001\",\"image\":\"https://example.com/product.jpg\",\"name\":\"Premium Wireless Headphones\",\"description\":\"High-quality noise-canceling headphones with 30-hour battery life\",\"salePrice\":99.99,\"price\":599.99,\"quantity\":100,\"status\": \"ACTIVE\",\"timeStart\":\"2025-12-06T00:00:00.000Z\",\"timeEnd\": \"2025-12-08T10:00:00.000Z\"}",
    flashSaleItemStockEmpty: "{\"id\":\"flash-item-001\",\"image\":\"https://example.com/product.jpg\",\"name\":\"Premium Wireless Headphones\",\"description\":\"High-quality noise-canceling headphones with 30-hour battery life\",\"salePrice\":99.99,\"price\":599.99,\"quantity\":0,\"status\": \"ACTIVE\",\"timeStart\":\"2025-12-06T00:00:00.000Z\",\"timeEnd\": \"2025-12-08T10:00:00.000Z\"}",
    userExistNoPurchase: '{\"status\":\"NONE\",\"transactionId\":\"txn_1765218199510_006a1f66-b8e1-4763-86bf-735ea30ff6d4_a4omua3i1r\"}',
    userExistPurchaseSuccess: "{\"status\":\"SUCCESS\",\"transactionId\":\"txn_1765218199510_006a1f66-b8e1-4763-86bf-735ea30ff6d4_a4omua3i1r\"}"
} 

export {
    fixtureRedis
}