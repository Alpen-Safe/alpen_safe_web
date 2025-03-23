// components/create-wallet/scheme-selector.tsx
'use client';

import { useState } from 'react';
import { Shield, Users, Check } from "lucide-react";

type SchemeOption = {
  id: string;
  name: string;
  description: string;
  signers: number;
  required: number;
};

export function SchemeSelector() {
  const [selected, setSelected] = useState<string>('2of3');

  const schemes: SchemeOption[] = [
    {
      id: '2of3',
      name: '2 of 3 Multi-Signature',
      description: 'Requires 2 signatures to authorize transactions.',
      signers: 3,
      required: 2
    },
    {
      id: '3of5',
      name: '3 of 5 Multi-Signature',
      description: 'Requires 3 signatures to authorize transactions.',
      signers: 5,
      required: 3
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {schemes.map((scheme) => (
        <div
          key={scheme.id}
          className={`border rounded-lg p-4 cursor-pointer transition-colors ${
            selected === scheme.id
              ? 'border-blue-600 dark:border-blue-400 bg-blue-50 dark:bg-blue-950'
              : 'hover:border-gray-300 dark:hover:border-gray-700'
          }`}
          onClick={() => setSelected(scheme.id)}
        >
          <div className="flex justify-between">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                selected === scheme.id
                  ? 'bg-blue-600'
                  : 'bg-muted'
              }`}>
                {selected === scheme.id ? (
                  <Shield className="h-5 w-5 text-white" />
                ) : (
                  <Users className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              <div>
                <h3 className="font-medium">{scheme.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {scheme.description}
                </p>
                <div className="flex mt-2">
                  {Array.from({ length: scheme.signers }).map((_, i) => (
                    <div 
                      key={i} 
                      className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                        i < scheme.required
                          ? 'bg-blue-100 border-blue-300 dark:bg-blue-900 dark:border-blue-700'
                          : 'bg-gray-100 border-gray-300 dark:bg-gray-800 dark:border-gray-700'
                      } -ml-1 first:ml-0`}
                    >
                      {i === scheme.signers - 1 ? 'A' : (i + 1)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {selected === scheme.id && (
              <div className="h-6 w-6 rounded-full bg-blue-600 flex items-center justify-center">
                <Check className="h-4 w-4 text-white" />
              </div>
            )}
          </div>
          <input
            type="radio"
            name="scheme"
            value={scheme.id}
            checked={selected === scheme.id}
            onChange={() => setSelected(scheme.id)}
            className="sr-only"
            // Make sure this is actually submitted with the form
            required
          />
        </div>
      ))}
    </div>
  );
}