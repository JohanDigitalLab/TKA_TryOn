import StudentDashboard from "@/components/student/dashboard";
export { SubscriptionPlans } from "@/components/student/subscription-plans";

// Keep legacy package deep links and query parameters without a redirect hop.
export default function SubscriptionPage() {
  return <StudentDashboard showPlans />;
}
