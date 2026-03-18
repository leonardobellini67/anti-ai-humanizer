import { RuleCard } from "@/components/rules/rule-card";

interface RuleData {
  id: string;
  category: string;
  name: string;
  description: string;
  example_bad: string;
  example_good: string;
  severity: string;
  radar_axis: string;
}

interface RulesGridProps {
  rules: RuleData[];
}

export function RulesGrid({ rules }: RulesGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {rules.map((rule) => (
        <RuleCard key={rule.id} rule={rule} />
      ))}
    </div>
  );
}
