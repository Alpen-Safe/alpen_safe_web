import { signUpAction } from "@/app/actions";
import { FormMessage, Message } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { SmtpMessage } from "../smtp-message";

export default async function Signup(props: {
  searchParams: Promise<Message>;
}) {
  const searchParams = await props.searchParams;
  if ("message" in searchParams) {
    return (
      <div className="w-full flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <FormMessage message={searchParams} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center w-full py-12">
      <div className="w-full max-w-md">
        <form className="flex flex-col space-y-6">
          <div className="text-center mb-4">
            <h1 className="text-2xl font-bold mb-2">Create your Alpen account</h1>
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link className="text-blue-600 dark:text-blue-400 font-medium hover:underline" href="/sign-in">
                Sign in
              </Link>
            </p>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                name="email" 
                id="email"
                placeholder="you@example.com" 
                required 
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                type="password"
                name="password"
                id="password"
                placeholder="Your password"
                minLength={6}
                required
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Password must be at least 6 characters long
              </p>
            </div>
            
            <SubmitButton 
              formAction={signUpAction} 
              pendingText="Signing up..."
              className="w-full"
            >
              Sign up
            </SubmitButton>
            
            <FormMessage message={searchParams} />
          </div>
        </form>
        <SmtpMessage />
      </div>
    </div>
  );
}