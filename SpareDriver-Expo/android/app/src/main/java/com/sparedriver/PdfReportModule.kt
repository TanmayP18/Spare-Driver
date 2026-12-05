package com.sparedriver

import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class PdfReportModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "PdfReportModule"

    @ReactMethod
    fun printHtml(html: String, jobName: String, promise: Promise) {
        UiThreadUtil.runOnUiThread {
            try {
                val webView = WebView(reactContext)
                webView.webViewClient = object : WebViewClient() {
                    override fun onPageFinished(view: WebView?, url: String?) {
                        val currentActivity = reactContext.currentActivity ?: reactContext
                        val printManager =
                            currentActivity.getSystemService(Context.PRINT_SERVICE) as? PrintManager
                        if (printManager != null) {
                            val printAdapter = webView.createPrintDocumentAdapter(jobName)
                            val printJob = printManager.print(
                                jobName,
                                printAdapter,
                                PrintAttributes.Builder()
                                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                    .build()
                            )
                            promise.resolve(printJob != null)
                        } else {
                            promise.reject("PRINT_ERROR", "Print service is unavailable on this device")
                        }
                    }
                }
                webView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
            } catch (e: Exception) {
                promise.reject("PRINT_EXCEPTION", e.message, e)
            }
        }
    }

    @ReactMethod
    fun generateAndShareReport(summaryJson: String, fileName: String, title: String, promise: Promise) {
        try {
            val json = JSONObject(summaryJson)
            val monthName = json.optString("monthName", "")
            val year = json.optInt("year", 2026)
            val driverName = json.optString("driverName", "Driver")
            val driverPhone = json.optString("driverPhone", "")
            val completedTripCount = json.optInt("completedTripCount", 0)
            val totalGrossRevenue = json.optDouble("totalGrossRevenue", 0.0)
            val totalDriverEarnings = json.optDouble("totalDriverEarnings", 0.0)
            val totalFoodAllowance = json.optDouble("totalFoodAllowance", 0.0)
            val totalTollsAndExtras = json.optDouble("totalTollsAndExtras", 0.0)
            val totalCustomerReimbursements = json.optDouble("totalCustomerReimbursements", 0.0)
            val items: JSONArray = json.optJSONArray("items") ?: JSONArray()

            // Standard A4: 595 x 842 points (72 dpi)
            val doc = PdfDocument()
            val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
            val page = doc.startPage(pageInfo)
            val canvas: Canvas = page.canvas

            val paint = Paint()
            paint.isAntiAlias = true

            // Header Banner
            paint.color = Color.rgb(37, 99, 235) // #2563EB primary blue
            canvas.drawRect(0f, 0f, 595f, 75f, paint)

            paint.color = Color.WHITE
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            paint.textSize = 20f
            canvas.drawText("SPARE DRIVER", 30f, 38f, paint)

            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
            paint.textSize = 11f
            canvas.drawText("Monthly Driver Revenue & Reimbursement Statement", 30f, 56f, paint)

            paint.textSize = 10f
            val dateStamp = SimpleDateFormat("dd MMM yyyy, HH:mm", Locale.ENGLISH).format(Date())
            canvas.drawText("Generated: $dateStamp", 430f, 56f, paint)

            // Period & Driver Metadata Box
            var yPos = 105f
            paint.color = Color.rgb(241, 245, 249) // #F1F5F9
            canvas.drawRoundRect(30f, yPos, 565f, yPos + 60f, 8f, 8f, paint)

            paint.color = Color.rgb(15, 23, 42)
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            paint.textSize = 13f
            canvas.drawText("Period: $monthName $year", 45f, yPos + 24f, paint)
            canvas.drawText("Driver: $driverName", 45f, yPos + 46f, paint)

            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
            paint.textSize = 11f
            if (driverPhone.isNotEmpty()) {
                canvas.drawText("Phone: $driverPhone", 330f, yPos + 24f, paint)
            }
            canvas.drawText("Kolhapur Service Region, Maharashtra", 330f, yPos + 46f, paint)

            yPos += 78f

            // Key Metrics Summary Cards (2x2 grid)
            // 1. Total Gross Revenue
            paint.color = Color.rgb(238, 242, 255) // Indigo tint
            canvas.drawRoundRect(30f, yPos, 285f, yPos + 55f, 6f, 6f, paint)
            paint.color = Color.rgb(79, 70, 229)
            paint.textSize = 9f
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            canvas.drawText("TOTAL GROSS REVENUE (ALL IN)", 42f, yPos + 18f, paint)
            paint.textSize = 17f
            canvas.drawText(String.format(Locale.ENGLISH, "₹%,.0f", totalGrossRevenue), 42f, yPos + 42f, paint)

            // 2. Completed Trips
            paint.color = Color.rgb(243, 244, 246)
            canvas.drawRoundRect(310f, yPos, 565f, yPos + 55f, 6f, 6f, paint)
            paint.color = Color.rgb(55, 65, 81)
            paint.textSize = 9f
            canvas.drawText("COMPLETED TRIPS", 322f, yPos + 18f, paint)
            paint.textSize = 17f
            canvas.drawText("$completedTripCount Trips", 322f, yPos + 42f, paint)

            yPos += 62f

            // 3. Driver Earnings
            paint.color = Color.rgb(236, 253, 245) // Green tint
            canvas.drawRoundRect(30f, yPos, 285f, yPos + 55f, 6f, 6f, paint)
            paint.color = Color.rgb(5, 150, 105)
            paint.textSize = 9f
            canvas.drawText("DRIVER SERVICE EARNINGS", 42f, yPos + 18f, paint)
            paint.textSize = 16f
            canvas.drawText(String.format(Locale.ENGLISH, "₹%,.0f", totalDriverEarnings), 42f, yPos + 42f, paint)

            // 4. Customer Reimbursements (Food + Tolls)
            paint.color = Color.rgb(254, 243, 199) // Amber tint
            canvas.drawRoundRect(310f, yPos, 565f, yPos + 55f, 6f, 6f, paint)
            paint.color = Color.rgb(180, 83, 9)
            paint.textSize = 9f
            canvas.drawText("CUSTOMER REIMBURSEMENTS (FOOD & TOLLS)", 322f, yPos + 18f, paint)
            paint.textSize = 16f
            canvas.drawText(String.format(Locale.ENGLISH, "₹%,.0f", totalCustomerReimbursements), 322f, yPos + 42f, paint)

            yPos += 72f

            // Reimbursement details subnote
            paint.color = Color.rgb(100, 116, 139)
            paint.textSize = 9f
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
            val subnote = String.format(
                Locale.ENGLISH,
                "• Includes ₹%,.0f mandatory ₹500/day food allowances and ₹%,.0f tolls/parking reimbursed by customers.",
                totalFoodAllowance, totalTollsAndExtras
            )
            canvas.drawText(subnote, 32f, yPos, paint)

            yPos += 18f

            // Table Header
            paint.color = Color.rgb(226, 232, 240)
            canvas.drawRect(30f, yPos, 565f, yPos + 22f, paint)

            paint.color = Color.rgb(30, 41, 59)
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            paint.textSize = 9f

            canvas.drawText("DATE", 36f, yPos + 15f, paint)
            canvas.drawText("CUSTOMER", 100f, yPos + 15f, paint)
            canvas.drawText("TYPE", 225f, yPos + 15f, paint)
            canvas.drawText("BASE FARE", 290f, yPos + 15f, paint)
            canvas.drawText("FOOD ALLOW.", 365f, yPos + 15f, paint)
            canvas.drawText("TOLLS/EXTRAS", 445f, yPos + 15f, paint)
            canvas.drawText("TOTAL", 525f, yPos + 15f, paint)

            yPos += 24f

            // Table Rows
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
            paint.textSize = 8.5f

            if (items.length() == 0) {
                paint.color = Color.rgb(148, 163, 184)
                paint.textSize = 11f
                canvas.drawText("No completed trips recorded for $monthName $year.", 170f, yPos + 35f, paint)
                yPos += 60f
            } else {
                val maxRows = Math.min(items.length(), 25)
                for (i in 0 until maxRows) {
                    val row = items.getJSONObject(i)
                    val rDate = row.optString("date", "")
                    val rCust = row.optString("customerName", "Customer")
                    val rType = row.optString("tripType", "local")
                    val rBase = row.optDouble("baseFare", 0.0)
                    val rFood = row.optDouble("foodAllowance", 0.0)
                    val rTolls = row.optDouble("tollsAndExtras", 0.0)
                    val rTotal = row.optDouble("tripTotal", 0.0)

                    if (i % 2 == 1) {
                        paint.color = Color.rgb(248, 250, 252)
                        canvas.drawRect(30f, yPos, 565f, yPos + 18f, paint)
                    }

                    paint.color = Color.rgb(30, 41, 59)
                    canvas.drawText(if (rDate.length > 10) rDate.substring(0, 10) else rDate, 36f, yPos + 13f, paint)
                    canvas.drawText(if (rCust.length > 18) rCust.substring(0, 16) + ".." else rCust, 100f, yPos + 13f, paint)
                    canvas.drawText(rType.replaceFirstChar { it.uppercase() }, 225f, yPos + 13f, paint)
                    canvas.drawText(String.format(Locale.ENGLISH, "₹%,.0f", rBase), 290f, yPos + 13f, paint)
                    canvas.drawText(String.format(Locale.ENGLISH, "₹%,.0f", rFood), 365f, yPos + 13f, paint)
                    canvas.drawText(String.format(Locale.ENGLISH, "₹%,.0f", rTolls), 445f, yPos + 13f, paint)
                    canvas.drawText(String.format(Locale.ENGLISH, "₹%,.0f", rTotal), 525f, yPos + 13f, paint)

                    yPos += 18f
                    if (yPos > 770f) break
                }
            }

            // Footer Section
            paint.color = Color.rgb(203, 213, 225)
            canvas.drawLine(30f, 790f, 565f, 790f, paint)

            paint.color = Color.rgb(100, 116, 139)
            paint.textSize = 8.5f
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
            canvas.drawText("Spare Driver Platform • Official Driver Monthly Revenue Statement • Kolhapur, MH", 30f, 808f, paint)
            canvas.drawText("Confidential • Retain for your accounting records", 360f, 808f, paint)

            doc.finishPage(page)

            // Save PDF to cache directory
            val cacheDir = reactContext.cacheDir
            val safeFileName = if (fileName.endsWith(".pdf")) fileName else "$fileName.pdf"
            val pdfFile = File(cacheDir, safeFileName)
            val outputStream = FileOutputStream(pdfFile)
            doc.writeTo(outputStream)
            outputStream.flush()
            outputStream.close()
            doc.close()

            // Share via FileProvider & Intent.ACTION_SEND
            val contentUri = FileProvider.getUriForFile(
                reactContext,
                "${reactContext.packageName}.fileprovider",
                pdfFile
            )

            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "application/pdf"
                putExtra(Intent.EXTRA_STREAM, contentUri)
                putExtra(Intent.EXTRA_SUBJECT, title)
                putExtra(Intent.EXTRA_TEXT, "$title - Generated by Spare Driver")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }

            val chooser = Intent.createChooser(shareIntent, title).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(chooser)

            promise.resolve(pdfFile.absolutePath)
        } catch (e: Exception) {
            promise.reject("PDF_GEN_ERROR", e.message, e)
        }
    }
}
