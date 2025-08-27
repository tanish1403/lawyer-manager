export default function FormTemplatesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="container mx-auto py-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Form Templates</h1>
        <p className="text-muted-foreground">
          Create and manage your form templates
        </p>
      </div>
      {children}
    </div>
  );
}
