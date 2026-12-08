"use client";

import React from "react";
import { TailSpin } from "react-loader-spinner";
import { useModelLoadingIndicatorContext } from "../../cache/ModelLoadingIndicatorContext";

type Props = {};

const LoadingIndicator = ({}: Props) => {
  const { isLoading } = useModelLoadingIndicatorContext();
  return (
    <>
      {isLoading && (
        <div className="ml-1 mt-1">
          <TailSpin
            visible={true}
            height="24"
            width="24"
            ariaLabel="tail-spin-loading"
            radius="1"
            strokeWidth={5}
            wrapperStyle={{}}
            wrapperClass="loader"
          />
        </div>
      )}
    </>
  );
};

export default LoadingIndicator;
