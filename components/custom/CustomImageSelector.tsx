"use client";

import React, { useState } from "react";
import { useDropzone } from "react-dropzone";

import {
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@restura/components/ui/form";
import { Control, FieldValues, Path } from "react-hook-form";

import Image from "next/image";
import { AxiosProgressEvent } from "axios";
import { Button } from "@restura/components/ui/button";
import { cn } from "@restura/lib/utils";

import { uploadImageToCloudinary } from "@restura/lib/api";
import { Progress } from "@restura/components/ui/progress";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";

const apiKey = process.env.NEXT_PUBLIC_API_KEY;
const uploadPreset = process.env.NEXT_PUBLIC_UPLOAD_PRESET;

interface ImageSelectorProps {
  selected: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder: string;
}

export function ImageSelector({ selected, onChange }: ImageSelectorProps) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const image = selected || "";

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setProgress(0);
    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset as string);
    formData.append("api_key", apiKey as string);
    try {
      const res = await uploadImageToCloudinary(formData, (e: AxiosProgressEvent) =>
        setProgress(Math.round((e.loaded * 100) / (e.total || e.loaded || 1)))
      );
      onChange(res.data.secure_url ?? res.data.url);
    } catch {
      setError("That picture didn't upload. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const { getRootProps, getInputProps, open, isDragActive } = useDropzone({
    onDrop: (files) => upload(files[0]),
    accept: { "image/png": [], "image/jpeg": [], "image/webp": [] },
    multiple: false,
    disabled: loading,
    // With a photo showing, only the Replace button opens the picker.
    noClick: !!image,
    noKeyboard: !!image,
  });

  return (
    <div className="space-y-2">
      <div
        {...getRootProps()}
        className={cn(
          "relative flex w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-border bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          image ? "aspect-[3/2]" : "cursor-pointer py-8 hover:bg-muted/50",
          isDragActive && "border-primary bg-primary/5"
        )}
      >
        <input {...getInputProps()} aria-label="Dish photo" />

        {image && (
          <Image src={image} alt="Dish photo" fill sizes="(min-width: 768px) 560px, 100vw" className="object-cover" />
        )}

        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/85 p-6 text-center">
            <Progress value={progress} className="max-w-xs" />
            <p className="text-sm font-semibold">Uploading picture… {progress}%</p>
          </div>
        )}

        {!image && !loading && (
          <div className="text-center">
            <div className="mx-auto max-w-min rounded-md border p-2">
              <ImagePlus size="1.6em" aria-hidden />
            </div>
            <p className="mt-2 text-sm font-semibold">{isDragActive ? "Drop it here" : "Click or drag a photo here"}</p>
            <p className="text-xs text-muted-foreground">PNG, JPG or WebP · a square photo under 1 MB looks best</p>
          </div>
        )}
      </div>

      {image && !loading && (
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="h-10 rounded-full" onClick={open}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
            Replace photo
          </Button>
          <Button type="button" variant="ghost" className="h-10 rounded-full text-destructive" onClick={() => onChange("")}>
            <Trash2 className="mr-2 h-4 w-4" aria-hidden />
            Remove
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

interface CustomImageSelectorProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label?: string;
  placeHolder: string;
}
export default function CustomImageSelector<T extends FieldValues>({
  control,
  name,
  label,
  placeHolder,
}: CustomImageSelectorProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-muted-foreground font-bold">
            {label}
          </FormLabel>
          <ImageSelector
            selected={field.value}
            onChange={field.onChange}
            placeholder={placeHolder}
          />

          <FormMessage />
        </FormItem>
      )}
    />
  );
}
