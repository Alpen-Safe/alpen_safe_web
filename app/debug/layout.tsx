export default function DebugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mb-4">
        <h1 className="text-xl font-bold">Debug Mode</h1>
        <p className="text-sm text-muted-foreground">For development and testing purposes only</p>
      </div>
      {children}
    </div>
  );
} 