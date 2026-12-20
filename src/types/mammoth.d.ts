declare module "mammoth" {
  type ConvertResult = {
    value: string;
    messages: Array<{ type: string; message: string }>;
  };

  const mammoth: {
    convertToHtml(input: { buffer: Buffer }): Promise<ConvertResult>;
  };

  export default mammoth;
}
