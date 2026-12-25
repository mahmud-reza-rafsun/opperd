import { Role } from "@prisma/client";
import type { ISellerProfilePayload } from "../modules/seller/seller.service";

export interface IRequestUser {
  id: string;
  role: Role | string;
  email: string;
}

export interface ILoginUserPayload {
  email: string;
  password: string;
}

export interface IRegisterUserPayload {
  name: string;
  email: string;
  password: string;
  image: string
  // Optional: register-er somoy seller account-o khola jabe
  seller?: ISellerProfilePayload
}

export interface IChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export type NeedsVerification = {
  needsVerification: true;
  email: string;
};

export type SocialProvider =
  | "google"
  | "github"
  | "facebook"
  | "twitter"
  | "discord";

export type ISocialLoginSession = {
  user: { id: string };
};
