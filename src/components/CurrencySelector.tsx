import { useCurrency } from '@/contexts/CurrencyContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export const CurrencySelector = () => {
  const { currency, setCurrency } = useCurrency();

  return (
    <Select value={currency} onValueChange={(value) => setCurrency(value as 'INR' | 'USD')}>
      <SelectTrigger className="w-[100px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="INR">
          <span className="flex items-center gap-2">
            🇮🇳 ₹ INR
          </span>
        </SelectItem>
        <SelectItem value="USD">
          <span className="flex items-center gap-2">
            🇺🇸 $ USD
          </span>
        </SelectItem>
      </SelectContent>
    </Select>
  );
};
