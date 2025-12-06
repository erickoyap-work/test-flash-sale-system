interface Product {
  id: string;
  image: string;
  name: string;
  description: string;
  salePrice: number;
  price: number;
  quantity: number;
  status: FlashSaleItemStatus;
  timeStart: string; // ISO string
  timeEnd: string;   // ISO string
}

interface User {
  id: string;
  name: string;
  email: string;
}