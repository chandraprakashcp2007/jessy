/// <reference types="node" />

import { Request as ExpressRequest } from "express";

declare namespace Express {
  interface Request {
    user?: {
      id: string;
      email: string;
      role: string;
    };
  }
}

// Extend NodeJS process.env so process.env["KEY"] works without index-signature errors.
declare namespace NodeJS {
  interface ProcessEnv {
    [key: string]: string | undefined;
  }
}
