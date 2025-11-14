"use client"

import { useState } from "react"
import { Navbar } from "@/components/navbar"
import AdminNav from "@/components/admin/admin-nav"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { Save, Database, Shield, RefreshCw } from "lucide-react"

export default function AdminSettingsPage() {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isTestingDb, setIsTestingDb] = useState(false)
  const [isRebuilding, setIsRebuilding] = useState(false)

  const handleTestDbConnection = async () => {
    setIsTestingDb(true)
    try {
      const response = await fetch("/api/admin/test-db-connection")
      if (response.ok) {
        toast({
          title: "Connection successful",
          description: "Database connection is working properly",
        })
      } else {
        toast({
          title: "Connection failed",
          description: "Failed to connect to the database",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred while testing the connection",
        variant: "destructive",
      })
    } finally {
      setIsTestingDb(false)
    }
  }

  const handleRebuildRecommendations = async () => {
    if (!confirm("Are you sure you want to rebuild all recommendation models? This may take some time.")) {
      return
    }

    setIsRebuilding(true)
    try {
      const response = await fetch("/api/admin/rebuild-recommendations", {
        method: "POST",
      })

      if (response.ok) {
        toast({
          title: "Rebuild initiated",
          description: "Recommendation models are being rebuilt in the background",
        })
      } else {
        toast({
          title: "Rebuild failed",
          description: "Failed to initiate recommendation model rebuild",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred",
        variant: "destructive",
      })
    } finally {
      setIsRebuilding(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-64 flex-shrink-0">
            <AdminNav />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white mb-6">Admin Settings</h1>

            <Tabs defaultValue="general" className="w-full">
              <TabsList className="bg-gray-900 border-gray-800">
                <TabsTrigger value="general" className="data-[state=active]:bg-primary">
                  General
                </TabsTrigger>
                <TabsTrigger value="database" className="data-[state=active]:bg-primary">
                  Database
                </TabsTrigger>
                <TabsTrigger value="security" className="data-[state=active]:bg-primary">
                  Security
                </TabsTrigger>
              </TabsList>

              <TabsContent value="general">
                <Card className="bg-black/60 border-gray-800">
                  <CardHeader>
                    <CardTitle className="text-white">General Settings</CardTitle>
                    <CardDescription>Configure general application settings</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form className="space-y-6">
                      <div className="space-y-2">
                        <Label htmlFor="site_name" className="text-white">
                          Site Name
                        </Label>
                        <Input id="site_name" defaultValue="MoviePal" className="bg-gray-900 border-gray-700" />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="site_description" className="text-white">
                          Site Description
                        </Label>
                        <Textarea
                          id="site_description"
                          defaultValue="Your Personal Movie Recommendation System"
                          className="bg-gray-900 border-gray-700 resize-none"
                          rows={3}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label htmlFor="maintenance_mode" className="text-white">
                            Maintenance Mode
                          </Label>
                          <p className="text-sm text-gray-400">Put the site in maintenance mode</p>
                        </div>
                        <Switch id="maintenance_mode" />
                      </div>

                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          className="bg-primary hover:bg-primary/90 text-white"
                          disabled={isSubmitting}
                        >
                          <Save className="h-4 w-4 mr-2" />
                          Save Settings
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="database">
                <Card className="bg-black/60 border-gray-800">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Database className="h-5 w-5 mr-2 text-blue-500" />
                      Database Settings
                    </CardTitle>
                    <CardDescription>Manage database connection and operations</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-white font-medium">Test Database Connection</h3>
                        <p className="text-sm text-gray-400">Verify that the application can connect to the database</p>
                      </div>
                      <Button
                        variant="outline"
                        className="border-blue-900 text-blue-500 hover:bg-blue-900/20"
                        onClick={handleTestDbConnection}
                        disabled={isTestingDb}
                      >
                        {isTestingDb ? (
                          <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mr-2" />
                        ) : (
                          <Database className="h-4 w-4 mr-2" />
                        )}
                        Test Connection
                      </Button>
                    </div>

                    <div className="border-t border-gray-800 pt-6">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="text-white font-medium">Rebuild Recommendation Models</h3>
                          <p className="text-sm text-gray-400">
                            Recalculate all recommendation models with the latest data
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          className="border-green-900 text-green-500 hover:bg-green-900/20"
                          onClick={handleRebuildRecommendations}
                          disabled={isRebuilding}
                        >
                          {isRebuilding ? (
                            <div className="h-4 w-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin mr-2" />
                          ) : (
                            <RefreshCw className="h-4 w-4 mr-2" />
                          )}
                          Rebuild Models
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="security">
                <Card className="bg-black/60 border-gray-800">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Shield className="h-5 w-5 mr-2 text-yellow-500" />
                      Security Settings
                    </CardTitle>
                    <CardDescription>Configure security settings for the application</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="require_email_verification" className="text-white">
                          Require Email Verification
                        </Label>
                        <p className="text-sm text-gray-400">Users must verify their email before accessing the site</p>
                      </div>
                      <Switch id="require_email_verification" defaultChecked />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="allow_registrations" className="text-white">
                          Allow New Registrations
                        </Label>
                        <p className="text-sm text-gray-400">Enable or disable new user registrations</p>
                      </div>
                      <Switch id="allow_registrations" defaultChecked />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password_min_length" className="text-white">
                        Minimum Password Length
                      </Label>
                      <Input
                        id="password_min_length"
                        type="number"
                        defaultValue="8"
                        min="6"
                        max="32"
                        className="bg-gray-900 border-gray-700 w-24"
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        className="bg-primary hover:bg-primary/90 text-white"
                        disabled={isSubmitting}
                      >
                        <Save className="h-4 w-4 mr-2" />
                        Save Security Settings
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  )
}
