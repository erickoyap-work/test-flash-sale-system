import { useParams } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";

import type { RootState } from "../store";
import { Button, Dropdown } from "../components";
import { TransactionStatus, FlashSaleItemStatus } from "../enum";
import Shimmering from "../components/Shimmering";
import { loadFlashSaleItem } from "../lib/services/FlashSaleService";
import { getTransactionStatus, purchaseItem } from "../lib/services/TransactionService";
import { formatTime } from "../lib/utils/common";
import {
  setFlashSaleProduct,
  setPurchaseStatus,
  decrementTimeLeft,
  setLoading,
  setError,
} from "../lib/reducers/productSlice";

const FlashSaleProduct = () => {
  const dispatch = useDispatch();
  const params = useParams<{ id: string }>();
  
  const { loginStatus, accessToken } = useSelector((state: RootState) => state.auth);
  const {
    flashSaleProduct,
    timeLeft,
    purchaseStatus,
    flashSaleItemStatus,
    discount,
    isLoading,
  } = useSelector((state: RootState) => state.product);

  useEffect(() => {
    const fetchFlashSaleProduct = async () => {
      try {
        dispatch(setLoading(true));
        const response = await loadFlashSaleItem();

        if (response.data) {
          const { item, purchaseStatus: status } = response.data;
          dispatch(setFlashSaleProduct(item));
          dispatch(setPurchaseStatus(status));
        }
      } catch (error) {
        dispatch(setError("Failed to load flash sale product"));
        toast.error("An error occurred while fetching the flash sale product. Please refresh the page again.");
      }
    };

    fetchFlashSaleProduct();
  }, [params.id, dispatch, loginStatus, accessToken]);

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => {
        dispatch(decrementTimeLeft());
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft, dispatch]);

  const handleBuy = async () => {
    if (purchaseStatus === TransactionStatus.PENDING || purchaseStatus === TransactionStatus.SUCCESS) {
      toast.error("You have already ordered this product");
    } else {
      try {
        await purchaseItem(flashSaleProduct!.id);
        toast.success("Order is being processed!");
        dispatch(setPurchaseStatus(TransactionStatus.PENDING));
      } catch (error) {
        toast.error("An error occurred while processing your order.");
      }
    }
  };

  const handleGetTransactionStatus = async () => {
    console.log("get transaction status");
    console.log(flashSaleProduct);
    try {
      const itemId = flashSaleProduct?.id;
      if (!itemId) {
        toast.error("Product not found");
        return;
      }
      const { status } = await getTransactionStatus(itemId);

      if (status) {
        dispatch(setPurchaseStatus(status));
        if (status === TransactionStatus.SUCCESS) {
          toast.success("Your order has been confirmed!");
        } else if (status === TransactionStatus.PENDING) {
          toast("Your order is still being processed...");
        }
      }
    } catch (error) {
      toast.error("Failed to check order status");
    }
  }
  const changeButtonText = (status: string) => {
    const isFlashSaleActive = flashSaleItemStatus === FlashSaleItemStatus.ACTIVE;

    if (flashSaleProduct && isFlashSaleActive) {
      if (flashSaleProduct.quantity <= 0) {
        return "Sold Out!";
      }
    }

    if (isFlashSaleActive) {
      switch (status) {
        case TransactionStatus.NONE:
          if (timeLeft <= 0) {
            return "Flash Sale has ended.";
          }
          return "BUY 1 NOW!";
        case TransactionStatus.PENDING:
          return "Order is being processed...";
        case TransactionStatus.SUCCESS:
          return "Order success!";
        default:
          return "BUY 1 NOW!";
      }
    } else if (flashSaleItemStatus === FlashSaleItemStatus.EXPIRED) {
      return "Flash Sale has ended.";
    } else {
      return "Flash Sale has not started yet.";
    }
  };

  const handleTimerText = () => {
    if (flashSaleProduct.quantity <= 0) {
      return "Sold out!";
    } else if (timeLeft <= 0) {
      return "Flash Sale has ended.";
    }
    else if (flashSaleItemStatus === FlashSaleItemStatus.UPCOMING) {
      return "Flash Sale starts in";
    } else if (flashSaleItemStatus === FlashSaleItemStatus.ACTIVE) {
      return "Hurry up! Offer ends in";
    } else {
      return "Flash Sale has ended.";
    }
  }

  const isDisabled = (): boolean => {
    const isFlashSaleNotActive = flashSaleItemStatus !== FlashSaleItemStatus.ACTIVE;
    const isOutOfStock = flashSaleProduct ? flashSaleProduct.quantity <= 0 : false;
    const isPurchasing = purchaseStatus !== TransactionStatus.NONE;
    const isTimeOut = timeLeft <= 0;

    return isTimeOut || isPurchasing || isFlashSaleNotActive || isOutOfStock;
  };

  return (
    <div className="max-w-screen-xl mx-auto px-5 max-[400px]:px-3">
      <div className="grid grid-cols-3 gap-x-8 max-md:grid-cols-1">
        {/* Product Image */}
        <div className="lg:col-span-2 relative">
          {!flashSaleProduct || isLoading ? (
            <Shimmering classConfig="w-full h-96" />
          ) : (
            <>
              <div className="absolute top-4 right-4 bg-black/70 px-4 py-2 rounded-lg z-10">
                <a className="text-white text-sm">
                  {handleTimerText()}
                  { flashSaleItemStatus !== FlashSaleItemStatus.ENDED && timeLeft > 0 && flashSaleProduct.quantity > 0&& (
                    <span className="text-lg text-orange-400 ml-2">{formatTime(timeLeft)}</span>
                  )}
                </a>
              </div>
              <img src={flashSaleProduct.image} alt={flashSaleProduct.name} className="w-full" />
            </>
          )}
        </div>
        {/* Product Details */}
        <div className="w-full flex flex-col gap-5 mt-9">
          <div className="flex flex-col gap-2">
            {!flashSaleProduct || isLoading ? (
              <>
                <Shimmering classConfig="h-10 w-full" />
                <Shimmering classConfig="h-6 w-24" />
              </>
            ) : (
              <>
                <h1 className="text-4xl">{flashSaleProduct.name}</h1>
                <p className="text-lg text-yellow-300 italic">
                  <a className="bg-red-500 flex items-center gap-1 w-fit">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                    </svg>
                    {discount}% OFF
                  </a>
                </p>
              </>
            )}
            {!flashSaleProduct || isLoading ? (
              <div className="flex items-center gap-2">
                <Shimmering classConfig="h-10 w-32" />
                <Shimmering classConfig="h-6 w-24" />
              </div>
            ) : (
              <p className="font-bold">
                <a className="text-4xl text-red-400">${flashSaleProduct.salePrice}</a>
                <a className="text-sm text-gray-300 line-through">${flashSaleProduct.price}</a>
              </p>
            )}
          </div>
          <div className="flex flex-col gap-3">
            {!flashSaleProduct || isLoading ? (
              <Shimmering classConfig="h-12 w-full" />
            ) : (
              <>
                <Button
                  mode={isDisabled() ? "gray" : "brown"}
                  text={changeButtonText(purchaseStatus)}
                  onClick={handleBuy}
                  disabled={isDisabled()}
                />
                {purchaseStatus === TransactionStatus.PENDING && (
                  <Button
                    mode="brown"
                    text="Check Order Status"
                    onClick={handleGetTransactionStatus}
                    disabled={false}
                  />
                )}
              </>
            )}
            <div className="divider my-0 grid grid-cols-2">
              {!flashSaleProduct || isLoading ? (
                <Shimmering classConfig="h-5 w-32" />
              ) : (
                  purchaseStatus === TransactionStatus.SUCCESS ? (
                    <p className="text-sm text-green-600 col-span-2 font-semibold">
                    You have successfully purchased this item.
                    </p>
                  ) : (
                    flashSaleItemStatus !== FlashSaleItemStatus.ENDED && timeLeft > 0 && flashSaleProduct.quantity > 0 && (
                      <p className="text-sm text-gray-600 col-span-1">
                        Only <span className="font-semibold text-red-500">{flashSaleProduct.quantity || 0}</span> left in stock!
                      </p>
                    )
                  )
                )
              }
            </div>
          </div>
          <div>
            {!flashSaleProduct || isLoading ? (
              <>
                <Shimmering classConfig="h-12 w-full mb-2" />
                <Shimmering classConfig="h-12 w-full" />
              </>
            ) : (
              <>
                <Dropdown dropdownTitle="Description">
                  <p className="mb-4">EarFun S1 Kids Headphones, Foldable Wired Headphones for Kids, 85dB Volume Limit, Stereo Sound, Adjustable Headband, Portable Lightweight On-Ear Headphone for School/Travel/Boys/Girls/PC, Black</p>
                  <p>Designed with kids in mind, these headphones offer a comfortable fit, HD stereo sound, and a safe volume limit of 85dB.</p>
                </Dropdown>
                <Dropdown dropdownTitle="Product Details">
                  <ul className="list-disc list-inside space-y-2 text-sm">
                    <li>85dB Safe Volume Limit. EarFun S1 kids headphones are specially designed for kids, the volume is limited to a safe sound level of 85dB to protect children's hearing. This effectively reduces loudness while still allowing every sound detail to be heard clearly.</li>
                    <li>Kids-friendly Materials & Comfort Fit. Certified with CPC safety standards and constructed from kids-friendly materials, the wired kids headphones feature soft yet sturdy earcaps, and 9-level adjustable headbands can fit different head shapes, providing a comfortable experience for all-day wearing.</li>
                    <li>HD Stereo Sound. Equipped with high-quality 40mm drivers and professional EarFun sound tuning, EarFun Kids Headphones deliver distortion-free sound. Kids can enjoy clear mid and high frequencies along with strong bass in educational videos, online courses, music, entertainment videos, and audiobooks.</li>
                    <li>Ultra Lightweight & Foldable Design. With the 90-degree rotatable and foldable design with 118g weight, the on-ear headphones minimize storage space, it's convenient for kids to carry and store the lightweight headphones whether going to school, traveling, or playing.</li>
                    <li>Universal Compatibility. With the standard 3.5mm headphone jack, the kids headphones wired are compatible with all devices that have a 3.5mm port, such as tablets, Chromebooks, Kindles, laptops, PCs, etc.</li>
                    <li>EarFun provides 18-month Hassle-free protection and quick response customer service. Please feel free to contact us if you have any questions.</li>
                  </ul>
                </Dropdown>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FlashSaleProduct;