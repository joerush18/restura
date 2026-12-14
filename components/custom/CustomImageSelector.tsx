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

import { Input } from "@restura/components/ui/input";
import Image from "next/image";

import { uploadImageToCloudinary } from "@restura/lib/api";
import { Progress } from "@restura/components/ui/progress";
import { CloudSun, XCircle } from "lucide-react";

const apiKey = process.env.NEXT_PUBLIC_API_KEY;
const uploadPreset = process.env.NEXT_PUBLIC_UPLOAD_PRESET;

interface ImageSelectorProps {
  selected: string;
  onChange: React.Dispatch<React.SetStateAction<string>>;
  className?: string;
  placeholder: string;
}

function ImageSelector({
  selected,
  onChange,
}: ImageSelectorProps) {
  const [loading, setLoading] = useState<boolean>(false);
  const [progress, setProgress] = useState(0);

  const [uploadedImagePath, setUploadedImagePath] = useState<string | null>(
    selected ?? ""
  );

  const onUploadProgress = (progressEvent: any) => {
    const percentage = Math.round(
      (progressEvent.loaded * 100) / progressEvent.total
    );
    setProgress(percentage);
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) {
      const selectedImage = event.target.files[0];
      handleImageUpload(selectedImage);
    }
  };

  const removeSelectedImage = (
    e: React.MouseEvent<SVGSVGElement, MouseEvent>
  ) => {
    e.stopPropagation();
    setLoading(false);
    setUploadedImagePath(null);
    onChange("");
  };

  const handleImageUpload = async (image: File) => {
    if (!image) return;
    setLoading(true);

    const formData = new FormData();
    formData.append("file", image);
    formData.append("upload_preset", uploadPreset as string);
    formData.append("api_key", apiKey as string);

    const res = await uploadImageToCloudinary(formData, onUploadProgress);
    if (res.status === 200) {
      setLoading(false);
      setUploadedImagePath(res.data.url);
      onChange(res.data.url);
    }
    return res;
  };

  const onDrop = async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const selectedImage = acceptedFiles[0];
      handleImageUpload(selectedImage);
    }
  };

  const { getRootProps, getInputProps } = useDropzone({ onDrop });

  return (
    <>
      <div
        {...getRootProps()}
        className=" flex items-center justify-center w-full"
      >
        <label
          htmlFor="dropzone-file"
          className="relative flex flex-col items-center justify-center w-full py-6 border-2 border-border border-dashed rounded-lg cursor-pointer bg-transparent hover:bg-muted/50"
        >
          {loading && (
            <div className="text-center max-w-md  ">
              <Progress value={progress} />
              <p className=" text-sm font-semibold">Uploading Picture</p>
              <p className=" text-xs text-muted-foreground">
                Do not refresh or perform any other action while the picture is
                being upload
              </p>
            </div>
          )}

          {!loading && !uploadedImagePath && (
            <div className="text-center">
              <div className=" border p-2 rounded-md max-w-min mx-auto">
                <CloudSun size="1.6em" />
              </div>

              <p className="mt-2 text-sm text-muted-foreground">
                <span className="font-semibold">Drag an image</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Click to upload &#40; image should be 500x500 px & under 1MB
                &#41;
              </p>
            </div>
          )}

          {uploadedImagePath && !loading && (
            <div className="text-center relative">
              <Image
                width={1000}
                height={1000}
                src={uploadedImagePath}
                className=" w-full object-contain max-h-16 mx-auto mt-2 mb-3 opacity-70"
                alt="uploaded image"
              />
              <XCircle
                className="text-destructive h-4 w-4 hover:opacity-80 absolute top-0 right-5 bg-card rounded-full"
                onClick={(e) => removeSelectedImage(e)}
              />
              <p className=" text-sm font-semibold">Picture Uploaded</p>
            </div>
          )}
        </label>

        <Input
          {...getInputProps()}
          id="dropzone-file"
          accept="image/png, image/jpeg"
          type="file"
          className="hidden"
          disabled={loading || uploadedImagePath !== null}
          onChange={handleImageChange}
        />
      </div>
    </>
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
            {...field}
            placeholder={placeHolder}
          />

          <FormMessage />
        </FormItem>
      )}
    />
  );
}
