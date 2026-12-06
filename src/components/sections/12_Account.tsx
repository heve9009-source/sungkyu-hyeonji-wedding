import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check } from 'lucide-react';
import { WeddingData, AccountItem } from '../../data/wedding';

interface AccountProps {
  data: WeddingData;
}

export const AccountSection: React.FC<AccountProps> = ({ data }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (accountNumber: string, key: string) => {
    navigator.clipboard.writeText(accountNumber).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    });
  };

  const renderColumn = (side: 'groom' | 'bride', title: string, accounts: AccountItem[]) => (
    <div className="space-y-2.5 text-left">
      {/* Column Header */}
      <div className="py-2 text-center border border-white/20 bg-white/[0.06]">
        <span className="text-xs font-serif tracking-widest text-white font-medium">
          {title}
        </span>
      </div>

      {/* Stacked Account Cards: 신랑/신부 -> 혼주 -> 혼주 */}
      <div className="space-y-2.5">
        {accounts.map((item, index) => {
          const itemKey = `${side}-${item.role}-${index}`;
          const isCopied = copiedKey === itemKey;
          return (
            <div
              key={itemKey}
              className="p-2.5 sm:p-3 border border-white/15 bg-white/[0.04] backdrop-blur-xs space-y-1.5"
            >
              {/* Name + Copy Button right next to name */}
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] sm:text-xs font-serif tracking-wide text-[#E8D4C8] font-medium whitespace-nowrap">
                  {item.role}({item.name})
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(item.accountNumber, itemKey)}
                  className="px-1.5 py-0.5 text-[9px] sm:text-[10px] tracking-wider font-serif border border-white/20 bg-white/5 text-white/85 hover:bg-white/15 hover:border-white/35 hover:text-white transition-all rounded-none flex items-center gap-0.5 shrink-0 cursor-pointer active:scale-95"
                  aria-label={`${item.name} 계좌번호 복사`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-2.5 h-2.5 text-white" />
                      <span>완료</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-2.5 h-2.5 text-white/65" />
                      <span>복사</span>
                    </>
                  )}
                </button>
              </div>

              {/* Bank & Account Number */}
              <div className="space-y-0.5">
                <span className="block font-serif text-[10px] sm:text-[11px] text-white/70 font-light">
                  {item.bank}
                </span>
                <p className="font-sans text-[11px] sm:text-xs text-white/95 tracking-tight font-light whitespace-nowrap">
                  {item.accountNumber}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <section id="account" className="py-14 px-3 sm:px-5 bg-transparent text-white text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
        className="max-w-md mx-auto space-y-7"
      >
        {/* Section Header: Pure Korean without English text */}
        <div className="space-y-2 px-3">
          <h2 className="font-serif text-2xl sm:text-3xl tracking-widest text-white uppercase font-light">
            마음 전하실 곳
          </h2>
          <p className="font-serif text-xs text-white/75 font-light leading-relaxed">
            축복해 주시는 따뜻한 마음 감사히 간직하며<br />
            서로를 아끼고 사랑하며 살아가겠습니다.
          </p>
        </div>

        {/* Clover Divider */}
        <div className="flex items-center justify-center gap-3">
          <span className="w-10 h-[1px] bg-white/25" />
          <span className="text-[11px] text-white/50 tracking-widest font-light">✤</span>
          <span className="w-10 h-[1px] bg-white/25" />
        </div>

        {/* Side-by-Side 2-Column Layout: 신랑측 (Left) & 신부측 (Right) */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-1">
          {renderColumn('groom', '신랑측 계좌번호', data.groom.accounts)}
          {renderColumn('bride', '신부측 계좌번호', data.bride.accounts)}
        </div>
      </motion.div>
    </section>
  );
};
