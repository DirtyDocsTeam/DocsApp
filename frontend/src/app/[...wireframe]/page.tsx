import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Authentication } from "@/features/account/Authentication";
import { Privacy } from "@/features/account/Privacy";
import { Help } from "@/features/help/Help";
import { Service } from "@/features/service/Service";
import { TemplateFill } from "@/features/templates/TemplateFill";
import { TemplateLibrary } from "@/features/templates/TemplateLibrary";
import { TemplateResults } from "@/features/templates/TemplateResults";
import { StyleCollections } from "@/features/themes/StyleCollections";
import { StyleEditor } from "@/features/themes/StyleEditor";
import { StyleExtraction } from "@/features/themes/StyleExtraction";
import { ValidationFlow } from "@/features/validation/ValidationFlow";
import { ConversionPreview } from "@/features/workspace/ConversionPreview";
import { ConversionSettings } from "@/features/workspace/ConversionSettings";
import { SourceErrors } from "@/features/workspace/SourceErrors";
import { Workspace } from "@/features/workspace/Workspace";

const paths = [
  "create/settings", "create/preview", "create/errors", "editor",
  "styles/new", "styles/edit", "styles/edit/department", "styles/rules/department", "styles/copy/gost", "styles/extract", "collections",
  "templates", "templates/new", "templates/fill/letter", "templates/batch/letter", "templates/result", "templates/results",
  "check", "check/report", "check/apply", "reverse", "login", "register", "register/confirm", "recover",
  "help", "help/api", "privacy", "privacy/delete", "service", "service/manage",
];

export function generateStaticParams() {
  return paths.map((path) => ({ wireframe: path.split("/") }));
}

async function WireframeRoute({ params }: Pick<PageProps<"/[...wireframe]">, "params">) {
  const { wireframe } = await params;
  const [section, mode, id] = wireframe;
  const path = wireframe.join("/");

  if (section === "styles" && wireframe.length <= 3) {
    if (mode === "new" || mode === "edit" || mode === "copy" || mode === "rules") {
      return <StyleEditor key={path} mode={mode} id={id ?? (mode === "new" ? undefined : "department")} />;
    }
  }
  if (section === "templates" && (mode === "fill" || mode === "batch") && wireframe.length <= 3) {
    return <TemplateFill key={path} id={id} batch={mode === "batch"} />;
  }

  switch (path) {
    case "create/settings": return <ConversionSettings />;
    case "create/preview": return <ConversionPreview />;
    case "create/errors": return <SourceErrors />;
    case "editor": return <div className="container main-content"><Workspace /></div>;
    case "styles/extract": return <StyleExtraction />;
    case "collections": return <StyleCollections />;
    case "templates": return <TemplateLibrary />;
    case "templates/new": return <TemplateLibrary adding />;
    case "templates/result": return <TemplateResults />;
    case "templates/results": return <TemplateResults batch />;
    case "check": return <ValidationFlow mode="check" />;
    case "check/report": return <ValidationFlow mode="report" />;
    case "check/apply": return <ValidationFlow mode="apply" />;
    case "reverse": return <ValidationFlow mode="reverse" />;
    case "login": return <Authentication mode="login" />;
    case "register": return <Authentication mode="register" />;
    case "register/confirm": return <Authentication mode="confirm" />;
    case "recover": return <Authentication mode="recover" />;
    case "help": return <Help />;
    case "help/api": return <Help api />;
    case "privacy": return <Privacy />;
    case "privacy/delete": return <Privacy deleting />;
    case "service": return <Service />;
    case "service/manage": return <Service manage />;
    default: notFound();
  }
}

export default function Page({ params }: PageProps<"/[...wireframe]">) {
  return <Suspense fallback={<p className="wf-screen" role="status">Открываем страницу…</p>}><WireframeRoute params={params} /></Suspense>;
}
