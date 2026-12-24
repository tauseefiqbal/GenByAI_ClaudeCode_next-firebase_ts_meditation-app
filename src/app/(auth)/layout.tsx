export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-12 sm:py-20">
      <div className="mx-auto max-w-md rounded-[2rem] border bg-card p-6 shadow-soft sm:p-10">
        {children}
      </div>
    </div>
  );
}
