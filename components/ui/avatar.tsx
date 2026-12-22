"use client";

import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";

import { cn, getInitials } from "#/lib/utils";

function Avatar({
  className,
  ...props
}: Omit<AvatarPrimitive.Root.Props, "className"> & { className?: string }) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn(
        "relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-black/5",
        className,
      )}
      {...props}
    />
  );
}

function AvatarImage({
  className,
  ...props
}: Omit<AvatarPrimitive.Image.Props, "className"> & { className?: string }) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn("aspect-square h-full w-full", className)}
      {...props}
    />
  );
}

function AvatarFallback({
  className,
  ...props
}: Omit<AvatarPrimitive.Fallback.Props, "className"> & { className?: string }) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "flex h-full w-full items-center justify-center rounded-full bg-shamiri-new-lighter-blue text-xs font-semibold text-shamiri-dark-blue",
        className,
      )}
      {...props}
    />
  );
}

export { Avatar, AvatarFallback, AvatarImage };

function UserAvatar({
  className,
  src,
  fallback,
  fallbackClasses,
  ...props
}: Omit<AvatarPrimitive.Root.Props, "className"> & { className?: string } & {
  src: string;
  fallback: string;
  fallbackClasses?: string;
}) {
  return (
    <Avatar
      data-slot="user-avatar"
      className={cn("h-11 w-11 rounded-full bg-foreground/5 dark:bg-foreground/10", className)}
      {...props}
    >
      <AvatarImage src={src} />
      <AvatarFallback className={cn("rounded-xl", fallbackClasses)}>
        {getInitials(fallback)}
      </AvatarFallback>
    </Avatar>
  );
}

function ImplementerAvatar({
  className,
  src,
  fallback,
  fallbackClasses,
  ...props
}: Omit<AvatarPrimitive.Root.Props, "className"> & { className?: string } & {
  src: string;
  fallback: string;
  fallbackClasses?: string;
}) {
  return (
    <Avatar
      data-slot="implementer-avatar"
      className={cn("h-11 w-11 rounded-lg bg-foreground/5 dark:bg-foreground/10", className)}
      {...props}
    >
      <AvatarImage src={src} />
      <AvatarFallback className={cn("rounded-lg", fallbackClasses)}>
        {getInitials(fallback)}
      </AvatarFallback>
    </Avatar>
  );
}

export { ImplementerAvatar as OrganizationAvatar, UserAvatar };
