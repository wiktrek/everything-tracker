package main

import (
	"fmt"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

// get debt from somewhere maybe a file or a db
func get_current_debt() int {
	return 0
}
func main() {
	r := gin.Default()
	debt := 0
	r.GET("/ping", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message": "pong",
		})
	})
	r.GET("/api/decrease/:amount", func(c *gin.Context) {
		amount, err := strconv.Atoi(c.Param("amount"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"message": "Wrong value",
			})
		}
		debt = debt - amount
		c.JSON(http.StatusOK, gin.H{
			"message": fmt.Sprintf("Debt decreased by %d", amount),
		})
	})
	r.GET("/api/increase/:amount", func(c *gin.Context) {
		amount, err := strconv.Atoi(c.Param("amount"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"message": "Wrong value",
			})
		}
		debt = debt + amount
		c.JSON(http.StatusOK, gin.H{
			"message": fmt.Sprintf("Debt increased by %d", amount),
		})
	})
	r.LoadHTMLGlob("templates/*")
	r.GET("/", func(c *gin.Context) {
		c.HTML(http.StatusOK, "index.html", gin.H{
			"debt": debt,
		})
	})
	r.Run()
}
