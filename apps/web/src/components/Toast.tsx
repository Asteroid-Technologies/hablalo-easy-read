import "./Toast.css";

interface ToastProps {
  readonly message: string;
}

export function Toast({ message }: ToastProps) {
  return (
    <div className={message === "" ? "toast" : "toast show"} role="status">
      {message}
    </div>
  );
}
