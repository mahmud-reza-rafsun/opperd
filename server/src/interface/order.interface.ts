import { Currency, OrderStatus, PaymentMethod } from "@prisma/client";

export interface ICreateOrderItem {
  productId: string;
  quantity: number;
}

export interface ICreateOrder {
  items: ICreateOrderItem[];
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingCountry?: string;
  shippingPostalCode?: string;
  paymentMethod?: PaymentMethod;
  note?: string;
  couponCode?: string;
}

// Payment module markOrderPaid() call kore ei info diye
export interface IOrderPaymentInfo {
  method?: PaymentMethod;
  transactionId?: string;
  gatewayResponse?: unknown;
  amount?: number;
  currency?: Currency;
}

export interface IUpdateOrderStatus {
  status: OrderStatus;
  trackingNumber?: string;
}
