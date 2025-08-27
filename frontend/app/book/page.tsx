import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Users } from "lucide-react";
import Link from "next/link";

export default function BookingLandingPage() {
  return (
    <div className="container mx-auto max-w-6xl py-12 px-4">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight mb-4">
          Easy Scheduling Ahead
        </h1>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
          Connect with our team members by scheduling meetings directly on their
          calendar.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        <Card>
          <CardHeader className="pb-3">
            <div className="p-2 w-fit bg-primary/10 rounded-lg mb-2">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <CardTitle>Choose a date</CardTitle>
            <CardDescription>
              Select the date that works best for your schedule
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Browse through available dates and find a day that works for you.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="p-2 w-fit bg-primary/10 rounded-lg mb-2">
              <Clock className="h-5 w-5 text-primary" />
            </div>
            <CardTitle>Pick a time slot</CardTitle>
            <CardDescription>Choose from available time slots</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Select a convenient time slot that fits your schedule.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="p-2 w-fit bg-primary/10 rounded-lg mb-2">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <CardTitle>Meet with us</CardTitle>
            <CardDescription>
              Receive a calendar invitation for your meeting
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            After confirming your booking, you&apos;ll receive a calendar
            invitation with all details.
          </CardContent>
        </Card>
      </div>

      <div className="text-center mb-12">
        <h2 className="text-2xl font-bold mb-6">Available Team Members</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {/* These would be dynamically generated from your team members */}
          <Card className="overflow-hidden">
            <div className="h-36 bg-gradient-to-r from-blue-500 to-purple-500"></div>
            <CardContent className="pt-6 pb-4 flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-gray-200 -mt-16 mb-4 border-4 border-white"></div>
              <CardTitle className="mb-1">John Doe</CardTitle>
              <p className="text-sm text-muted-foreground mb-4">
                Senior Developer
              </p>
              <Link href="/book/john-doe" passHref>
                <Button variant="outline" className="w-full">
                  Book a meeting
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="h-36 bg-gradient-to-r from-green-500 to-teal-500"></div>
            <CardContent className="pt-6 pb-4 flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-gray-200 -mt-16 mb-4 border-4 border-white"></div>
              <CardTitle className="mb-1">Jane Smith</CardTitle>
              <p className="text-sm text-muted-foreground mb-4">
                Product Manager
              </p>
              <Link href="/book/jane-smith" passHref>
                <Button variant="outline" className="w-full">
                  Book a meeting
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="h-36 bg-gradient-to-r from-orange-500 to-red-500"></div>
            <CardContent className="pt-6 pb-4 flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-gray-200 -mt-16 mb-4 border-4 border-white"></div>
              <CardTitle className="mb-1">Alex Johnson</CardTitle>
              <p className="text-sm text-muted-foreground mb-4">Design Lead</p>
              <Link href="/book/alex-johnson" passHref>
                <Button variant="outline" className="w-full">
                  Book a meeting
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
