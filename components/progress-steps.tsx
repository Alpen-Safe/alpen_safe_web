import { Check, LucideIcon } from 'lucide-react';

export interface Step {
  label: string;
  icon?: LucideIcon;
}

interface ProgressStepsProps {
  steps: Step[];
  currentStep: number;
  className?: string;
}

export function ProgressSteps({ steps, currentStep, className = '' }: ProgressStepsProps) {
  // Calculate progress percentage
  const progressPercentage = ((currentStep * 2 - 1) / (steps.length * 2)) * 100;

  return (
    <div className={`mb-8 ${className}`}>
      {/* Container for progress steps */}
      <div className="flex items-center relative">
        {/* Line that runs through all steps */}
        <div className="absolute left-0 right-0 h-1 bg-muted" style={{ top: '12px' }}></div>
        <div
          className="absolute left-0 h-1 bg-blue-600 transition-all duration-300 ease-in-out"
          style={{
            top: '12px',
            width: `${progressPercentage}%`,
          }}
        ></div>

        {/* Steps */}
        {steps.map((step, index) => {
          const isComplete = index < currentStep - 1;
          const isCurrent = index === currentStep - 1;
          const Icon = step.icon || Check;

          return (
            <div key={index} className="flex-1 flex flex-col items-center relative z-10">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  isComplete || isCurrent
                    ? 'bg-blue-600 text-white'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {isComplete ? (
                  <Check className="h-3 w-3" />
                ) : isCurrent ? (
                  <Icon className="h-3 w-3" />
                ) : (
                  <span className="text-xs">{index + 1}</span>
                )}
              </div>
              <span className="text-xs mt-2 text-muted-foreground">{step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
