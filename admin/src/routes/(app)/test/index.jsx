import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { toast } from "react-toastify";
import testService from "@/services/testService";

export const Route = createFileRoute("/(app)/test/")({
  component: RouteComponent,
});

const EVENT_TO_STATUS = {
  pickup_completed: "PICKUP_COMPLETED",
  sent_for_delivery: "IN_TRANSIT",
  order_dispatched: "IN_TRANSIT",
  order_arrived: "IN_TRANSIT",
  delivery_completed: "DELIVERED",
};

const EVENTS = Object.keys(EVENT_TO_STATUS);

function RouteComponent() {
  const [orderId, setOrderId] = useState("");
  const [event, setEvent] = useState("delivery_completed");
  const [test, setTest] = useState(false);

  const [loading, setLoading] = useState(false);

  const status = useMemo(() => EVENT_TO_STATUS[event] || "", [event]);

  const payload = useMemo(
    () =>
      JSON.stringify(
        {
          order_id: orderId,
          status: status,
          event: event,
          test: test,
        },
        null,
        2,
      ),
    [orderId, status, event, test],
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(payload);
  };

  const handleSubmit = async () => {
    if (!orderId) {
      toast.error("Order ID is required");
      return;
    }
    setLoading(true);
    try {
      await testService.postNCMWebhookTest({
        order_id: orderId,
        status,
        event,
        test,
      });
      toast.success("Webhook test sent successfully");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to send webhook test",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl p-6">
      <Card>
        <CardHeader>
          <CardTitle>NCM Order Event Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="order_id">Order ID</Label>
            <Input
              id="order_id"
              placeholder="e.g. 661"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="event">Event</Label>
            <Select value={event} onValueChange={setEvent}>
              <SelectTrigger id="event">
                <SelectValue placeholder="Select event" />
              </SelectTrigger>
              <SelectContent>
                {EVENTS.map((evt) => (
                  <SelectItem key={evt} value={evt}>
                    {evt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Status (auto)</Label>
            <Input value={status} readOnly className="bg-muted" />
          </div>

          <div className="flex items-center gap-3">
            <Switch id="test" checked={test} onCheckedChange={setTest} />
            <Label htmlFor="test">Test</Label>
          </div>

          <div className="space-y-2">
            <Label>Payload</Label>
            <pre className="bg-muted rounded-md p-3 text-sm overflow-auto">
              {payload}
            </pre>
          </div>

          <Button onClick={handleCopy} variant="outline" className="w-full">
            Copy Payload
          </Button>

          <Button onClick={handleSubmit} disabled={loading} className="w-full">
            {loading ? "Sending..." : "Send Webhook Test"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
