"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { buildLoginHref } from "@/lib/callback-url";

type LoginRequiredDialogProps = {
  // ログイン後に戻るページ(パスとクエリ)。null のときは閉じている
  returnTo: string | null;
  onClose: () => void;
  description: string;
};

// ログインが必要な操作を未ログインで行ったときに出す案内。ログインすると、開いたときのページに戻る
export function LoginRequiredDialog({ returnTo, onClose, description }: LoginRequiredDialogProps) {
  return (
    <Dialog
      open={returnTo !== null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>ログインが必要です</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>キャンセル</DialogClose>
          <Link href={buildLoginHref(returnTo ?? "/")} className={buttonVariants()}>
            ログイン
          </Link>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
