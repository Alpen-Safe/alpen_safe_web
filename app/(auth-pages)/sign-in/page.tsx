import { signInAction } from "@/app/actions";
import { FormMessage, Message } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";

export default async function Login(props: { searchParams: Promise<Message> }) {
  const searchParams = await props.searchParams;
  return (
    <div className="flex flex-col items-center justify-center w-full py-12">
      <div className="w-full max-w-md">
        <form className="flex flex-col space-y-6">
          <div className="text-center mb-4">
            <h1 className="text-2xl font-bold mb-2">Sign in to Alpen</h1>
            <p className="text-sm text-muted-foreground">
              Don't have an account?{" "}
              <Link className="text-blue-600 dark:text-blue-400 font-medium hover:underline" href="/sign-up">
                Sign up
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
              <div className="flex justify-between items-center">
                <Label htmlFor="password">Password</Label>
                <Link
                  className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                  href="/forgot-password"
                >
                  Forgot Password?
                </Link>
              </div>
              <Input
                type="password"
                name="password"
                id="password"
                placeholder="Your password"
                required
                className="w-full"
              />
            </div>
            
            <SubmitButton 
              pendingText="Signing In..." 
              formAction={signInAction}
              className="w-full"
            >
              Sign in
            </SubmitButton>
            
            <FormMessage message={searchParams} />
          </div>
        </form>
      </div>
    </div>
  );
}