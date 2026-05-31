// Midtrans Snap.js type declarations
interface SnapResult {
  order_id: string;
  transaction_status: string;
  payment_type: string;
  status_code: string;
  status_message: string;
  gross_amount: string;
  fraud_status?: string;
}

interface Snap {
  pay: (
    token: string,
    options: {
      onSuccess?: (result: SnapResult) => void;
      onPending?: (result: SnapResult) => void;
      onError?: (result: SnapResult) => void;
      onClose?: () => void;
    }
  ) => void;
}

interface Window {
  snap: Snap;
}
