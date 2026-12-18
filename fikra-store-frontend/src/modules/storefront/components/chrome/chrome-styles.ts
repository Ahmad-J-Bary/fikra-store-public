import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Heart,
  Menu,
  MessageCircle,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  Store,
  User,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { SocialGlyph } from "../SocialIcons";
import { SocialLinks } from "../SocialBar";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { STORE } from "@/shared/lib/store-config";
import { waLink } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { mediaUrl } from "@/shared/lib/api";
import { cartLineKey } from "@/app/contexts/model";
import { QtyStepper } from "@/shared/kit";
import { ProductArt } from "../ProductArt";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/shared/ui/sheet";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { CouponBox } from "../CouponBox";

export const iconBtn =
  "relative grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground";

export const navBase =
  "inline-flex h-10 shrink-0 items-center justify-center rounded-xl px-2.5 text-[13px] font-bold transition-colors lg:px-3.5 lg:text-sm";
export const navIdle = "text-muted-foreground hover:bg-muted hover:text-foreground";
export const navActive = "bg-primary text-primary-foreground shadow-card";

export const menuTabBase =
  "flex items-center justify-between rounded-xl px-3 py-2.5 font-bold transition-colors";
export const menuTabClass = (isActive: boolean) =>
  cn(menuTabBase, isActive ? navActive : "hover:bg-muted");
