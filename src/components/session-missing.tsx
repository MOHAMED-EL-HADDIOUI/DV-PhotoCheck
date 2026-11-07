import { ArrowRight, ImagePlus, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LocalizedLink as Link } from "@/i18n/link";
import { T } from "@/i18n/t";

export function SessionMissing({
  title,
  description,
  actionHref = "/upload",
  actionLabel = "Choose a photo",
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <Card className="mx-auto mt-10 max-w-lg">
      <CardContent className="flex flex-col items-center px-6 py-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
          <ImagePlus className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-serif text-2xl font-semibold tracking-[-0.03em]">
          <T k={title} />
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          <T k={description} />
        </p>
        <Button asChild className="mt-6">
          <Link href={actionHref}>
            <T k={actionLabel} />
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <LockKeyhole className="size-3.5 text-primary" aria-hidden="true" />
          <T k="Sessions stay in this tab. Refreshing clears them." />
        </p>
      </CardContent>
    </Card>
  );
}
