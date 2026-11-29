import Link from "next/link";

export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <section className="hm-page-header">
      <div className="hm-container">
        <p className="hm-breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>{title}</span>
        </p>
        <h1 className="hm-page-title">{title}</h1>
        {subtitle ? <p className="hm-page-sub">{subtitle}</p> : null}
      </div>
    </section>
  );
}
