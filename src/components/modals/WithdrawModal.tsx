"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Power, CreditCard, ChevronDown, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { requestCreatorWithdrawal } from "@/app/actions/creatorWallet";

interface WithdrawModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (amount: number, bankName: string, fee?: number) => void;
  currentBalance?: number;
  savedBank?: {
    bankName?: string | null;
    accountNumber?: string | null;
    accountHolderName?: string | null;
  };
}

const BANKS = [
  { id: "bca", name: "Bank BCA", logo: "BCA" },
  { id: "bni", name: "Bank BNI", logo: "BNI" },
  { id: "mandiri", name: "Bank Mandiri", logo: "MDR" },
  { id: "bri", name: "Bank BRI", logo: "BRI" },
];

export function WithdrawModal({ open, onOpenChange, onSuccess, currentBalance = 8450000, savedBank }: WithdrawModalProps) {
  const initialBank = BANKS.find((b) => b.name === savedBank?.bankName) || BANKS[0];
  const [selectedBank, setSelectedBank] = useState(initialBank);
  const [bankOpen, setBankOpen] = useState(false);
  const [accountNumber, setAccountNumber] = useState(savedBank?.accountNumber || "1234567890");
  const [accountHolderName, setAccountHolderName] = useState(savedBank?.accountHolderName || "Kreator CARPAIGN");
  const [amount, setAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const BALANCE = currentBalance;

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "").replace(/^0+/, "");
    setAmount(raw ? parseInt(raw).toLocaleString("id-ID") : "");
  };

  const numericAmount = parseInt(amount.replace(/\./g, "") || "0");
  const withdrawalFee = numericAmount >= 50000 ? Math.min(Math.round(numericAmount * 0.02), 10000) : 0;
  const netReceived = Math.max(0, numericAmount - withdrawalFee);

  const handleWithdraw = async () => {
    if (!numericAmount || numericAmount < 50000) {
      toast.error("Minimal penarikan Rp50.000");
      return;
    }
    if (numericAmount > BALANCE) {
      toast.error("Nominal melebihi saldo tersedia!");
      return;
    }
    if (!accountNumber.trim() || !accountHolderName.trim()) {
      toast.error("Lengkapi nomor dan nama pemilik rekening.");
      return;
    }
    setIsLoading(true);
    try {
      const res = await requestCreatorWithdrawal({
        amount: numericAmount,
        bankName: selectedBank.name,
        accountNumber: accountNumber.trim(),
        accountHolderName: accountHolderName.trim(),
      });
      setSuccess(true);
      if (onSuccess) {
        onSuccess(numericAmount, selectedBank.name, res.fee);
      }
      toast.success("Penarikan dana berhasil dicatat!", {
        description: `Dana bersih Rp${res.netAmount.toLocaleString("id-ID")} (setelah biaya kliring Rp${res.fee.toLocaleString("id-ID")}) dicairkan ke ${selectedBank.name} maks. 1×24 jam.`,
      });
      setTimeout(() => {
        setSuccess(false);
        setAmount("");
        onOpenChange(false);
      }, 1500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memproses penarikan dana.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#111316] border border-white/10 text-foreground max-w-md rounded-2xl shadow-2xl p-0 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />

        <DialogHeader className="px-8 pt-8 pb-4">
          <div className="flex items-center justify-center size-14 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/20 mx-auto mb-4 shadow-[0_0_20px_rgba(212,175,55,0.3)]">
            <Power className="size-6 text-[#D4AF37]" />
          </div>
          <DialogTitle className="text-center text-xl font-black text-white">
            Tarik Dana
          </DialogTitle>
          <p className="text-center text-sm text-muted-foreground mt-1">
            Saldo tersedia:{" "}
            <span className="text-[#D4AF37] font-bold">
              Rp{BALANCE.toLocaleString("id-ID")}
            </span>
          </p>
        </DialogHeader>

        <div className="px-8 pb-8 flex flex-col gap-5">
          {/* Bank Selector */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Bank Tujuan
            </label>
            <div className="relative">
              <button
                onClick={() => setBankOpen(!bankOpen)}
                className="w-full flex items-center justify-between gap-3 bg-[#1A1C20] border border-white/10 rounded-xl px-4 h-12 hover:border-white/20 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="size-8 rounded-lg bg-[#D4AF37]/20 flex items-center justify-center text-[10px] font-black text-[#D4AF37]">
                    {selectedBank.logo}
                  </div>
                  <span className="text-sm font-semibold text-white">{selectedBank.name}</span>
                </div>
                <ChevronDown className={`size-4 text-muted-foreground transition-transform ${bankOpen ? "rotate-180" : ""}`} />
              </button>
              {bankOpen && (
                <div className="absolute top-full mt-2 left-0 right-0 bg-[#1A1C20] border border-white/10 rounded-xl overflow-hidden z-50 shadow-xl">
                  {BANKS.map((bank) => (
                    <button
                      key={bank.id}
                      onClick={() => { setSelectedBank(bank); setBankOpen(false); }}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left"
                    >
                      <div className="size-8 rounded-lg bg-[#D4AF37]/20 flex items-center justify-center text-[10px] font-black text-[#D4AF37]">
                        {bank.logo}
                      </div>
                      <span className="text-sm font-medium text-white">{bank.name}</span>
                      {selectedBank.id === bank.id && <Check className="size-4 text-[#D4AF37] ml-auto" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Account Number & Holder */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Nomor Rekening
              </label>
              <Input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="1234567890"
                className="bg-[#1A1C20] border-white/10 text-white font-mono text-sm h-11 rounded-xl"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Atas Nama
              </label>
              <Input
                value={accountHolderName}
                onChange={(e) => setAccountHolderName(e.target.value)}
                placeholder="Nama Pemilik Rekening"
                className="bg-[#1A1C20] border-white/10 text-white text-sm h-11 rounded-xl"
              />
            </div>
          </div>

          {/* Amount */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Jumlah Penarikan
            </label>
            <div className="flex items-center gap-2 bg-[#1A1C20] border border-white/10 rounded-xl px-4 h-12 focus-within:border-[#D4AF37]/50 transition-colors">
              <span className="text-sm font-bold text-muted-foreground">Rp</span>
              <input
                type="text"
                placeholder="0"
                value={amount}
                onChange={handleAmountChange}
                className="flex-1 bg-transparent text-white font-bold text-lg outline-none"
              />
            </div>
            <div className="flex gap-2">
              {[50000, 150000, 500000, 1000000].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setAmount(Math.min(v, BALANCE || v).toLocaleString("id-ID"))}
                  className="flex-1 text-[10px] font-bold bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white border border-white/5 rounded-lg py-1.5 transition-colors"
                >
                  {v >= 1000000 ? `${v / 1000000}Jt` : `${v / 1000}K`}
                </button>
              ))}
            </div>
            {numericAmount >= 50000 && (
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 text-xs space-y-1.5 mt-1">
                <div className="flex justify-between text-white/60">
                  <span>Biaya Kliring Escrow (2%, maks. Rp10rb)</span>
                  <span className="font-mono text-white/80">- Rp{withdrawalFee.toLocaleString("id-ID")}</span>
                </div>
                <div className="flex justify-between font-bold text-white pt-1 border-t border-white/5">
                  <span>Dana Bersih Diterima</span>
                  <span className="text-[#D4AF37] font-mono">Rp{netReceived.toLocaleString("id-ID")}</span>
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <Button
            onClick={handleWithdraw}
            disabled={isLoading || success}
            className={`h-12 w-full rounded-xl font-black text-[15px] transition-all ${
              success
                ? "bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/30"
                : "bg-gradient-to-r from-[#D4AF37] to-[#b39023] text-black hover:opacity-90 shadow-[0_0_20px_rgba(212,175,55,0.4)]"
            }`}
          >
            {isLoading ? (
              <><Loader2 className="size-4 mr-2 animate-spin" /> Memproses...</>
            ) : success ? (
              <><Check className="size-4 mr-2" /> Berhasil!</>
            ) : (
              <><Power className="size-4 mr-2" /> Konfirmasi Tarik Dana</>
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Pencairan membutuhkan 1 hari kerja. Minimal penarikan Rp50.000
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
