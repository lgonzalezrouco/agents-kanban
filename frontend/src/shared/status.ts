export type StatusResponse = {
  status: string;
  service: string;
};

export type StatusFetcher = () => Promise<StatusResponse>;
