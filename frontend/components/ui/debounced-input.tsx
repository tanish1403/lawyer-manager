import React from "react";
import { Input } from "./input";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";

export function DebouncedInput({
  value: initialValue,
  onChange,
  debounce = 500,
  className,
  isSearching = false,
  showSearchIcon = false,
  ...props
}: {
  value: string | number;
  onChange: (value: string | number) => void;
  debounce?: number;
  className?: string;
  isSearching?: boolean;
  showSearchIcon?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange">) {
  const [value, setValue] = React.useState(initialValue);

  React.useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  React.useEffect(() => {
    const timeout = setTimeout(() => {
      onChange(value);
    }, debounce);

    return () => clearTimeout(timeout);
  }, [value, onChange, debounce]);

  if (showSearchIcon) {
    return (
      <div className="relative w-full">
        <Search
          className={cn(
            "absolute left-2.5 top-2.5 h-4 w-4",
            isSearching
              ? "animate-pulse text-blue-500"
              : "text-muted-foreground"
          )}
        />
        <Input
          {...props}
          className={cn("pl-8", className)}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={props.placeholder || "Search..."}
        />
      </div>
    );
  }

  return (
    <Input
      {...props}
      className={className}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder={props.placeholder || "Search..."}
    />
  );
}
