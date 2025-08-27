import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AppNavbar() {
  return (
    <nav className="flex items-center justify-between border-b p-4">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold text-primary">CloverQ</h1>
        <Select defaultValue="all">
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Practices" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Practices</SelectItem>
            <SelectItem value="criminal">Criminal Law</SelectItem>
            <SelectItem value="civil">Civil Law</SelectItem>
            <SelectItem value="corporate">Corporate Law</SelectItem>
            <SelectItem value="immigration">Immigration Law</SelectItem>
            <SelectItem value="environmental">Environmental Law</SelectItem>
            <SelectItem value="realestate">Real Estate Law</SelectItem>
          </SelectContent>
        </Select>
        <Select defaultValue="all">
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Regions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Regions</SelectItem>
            <SelectItem value="north">North</SelectItem>
            <SelectItem value="south">South</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="relative w-[400px]">
        <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 transform text-muted-foreground" />
        <Input
          placeholder="Search cases, tasks, or messages..."
          className="pl-8"
        />
      </div>
    </nav>
  );
}
