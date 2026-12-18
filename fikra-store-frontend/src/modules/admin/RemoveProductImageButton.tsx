import { useState } from "react";
import { X } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import type { ProductColor } from "@/modules/admin/product-editor-utils";

/**
 * Remove a product image. When the image is linked to a product color, ask the
 * admin whether to delete that color too.
 */
export function RemoveProductImageButton({
  url,
  colors,
  onRemoveImage,
  onRemoveColor,
  className,
}: {
  url: string;
  colors: ProductColor[];
  onRemoveImage: () => void;
  onRemoveColor: (colorIds: string[]) => void;
  className?: string | undefined;
}) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const linked = colors.filter((color) => color.image === url);

  const removeImage = () => {
    onRemoveImage();
    setOpen(false);
  };

  const removeImageAndColors = () => {
    onRemoveColor(linked.map((color) => color.id));
    onRemoveImage();
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        aria-label={t("editor.removeImage")}
        onClick={() => {
          if (linked.length === 0) onRemoveImage();
          else setOpen(true);
        }}
        className={className}
      >
        <X className="size-3" aria-hidden />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("editor.removeImageLinkedTitle")}</DialogTitle>
            <DialogDescription>
              {t("editor.removeImageLinkedBody")}{" "}
              <span className="font-bold text-foreground">
                {linked.map((color) => color.name).join("، ")}
              </span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button variant="outline" onClick={removeImage}>
              {t("editor.removeImageOnly")}
            </Button>
            <Button variant="destructive" onClick={removeImageAndColors}>
              {t("editor.removeImageAndColor")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
